import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DEVICE_BUILDERS } from '../three/devices.js';
import { createContactShadowTexture } from '../three/screenTextures.js';
import { useTheme } from '../context/ThemeContext.jsx';

// Reusable module-scope math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGl() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObjectTree(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

function computeDockLayout(width, height) {
  const aspect = width / Math.max(height, 1);
  if (width <= 860) {
    return { x: 0, y: 0.72, scale: 0.68, camZ: 7.4 };
  }
  if (width <= 1180) {
    return { x: Math.min(1.65, aspect * 1.15), y: 0.12, scale: 0.82, camZ: 6.8 };
  }
  return { x: 2.35, y: 0.15, scale: 0.94, camZ: 6.5 };
}

/**
 * Single persistent full-viewport Three.js background stage.
 * - During `phase === 'booting'`: device emerges & spins center-stage with orbital rings
 *   right behind the translucent SDC ASCII decoder loading animation.
 * - During `phase === 'docked'`: exact same 3D device smoothly glides and docks to the
 *   right side of the viewport, responding to subtle pointer parallax and page scroll.
 */
function SceneStage({ device = 'laptop', phase = 'booting' }) {
  const mountRef = useRef(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme.three);
  const phaseRef = useRef(phase);
  const deviceRef = useRef(device);
  const controllersRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    themeRef.current = theme.three;
    controllersRef.current?.applyTheme(theme.three);
  }, [theme]);

  useEffect(() => {
    phaseRef.current = phase;
    controllersRef.current?.onPhaseChange(phase);
  }, [phase]);

  useEffect(() => {
    if (deviceRef.current === device) return;
    deviceRef.current = device;
    controllersRef.current?.switchDevice(device);
  }, [device]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const isSoftwareGl = detectSoftwareGl();
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return undefined;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = window.innerWidth || 1440;
    const initH = window.innerHeight || 900;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const palette = themeRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bg);
    scene.fog = new THREE.FogExp2(palette.fog, 0.052);

    // Procedural Studio RoomEnvironment for authentic PBR metal/glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const layout = computeDockLayout(initW, initH);
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 80);
    camera.position.set(0, 0.9, layout.camZ);
    camera.lookAt(0, 0.1, 0);

    // Balanced warm/cool 3-point studio lighting + dual accent rims
    const keyLight = new THREE.DirectionalLight(palette.key, 2.35);
    keyLight.position.set(4.5, 6.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(palette.fill, palette.bg, 1.0);
    scene.add(hemi);

    const rim1 = new THREE.DirectionalLight(palette.rim, 2.0);
    rim1.position.set(-5.0, 2.4, -3.6);
    scene.add(rim1);

    const rim2 = new THREE.DirectionalLight(palette.rim2, 1.35);
    rim2.position.set(5.2, 0.6, -2.5);
    scene.add(rim2);

    // Subtle receding perspective grid floor
    const grid = new THREE.GridHelper(38, 38, palette.grid, palette.grid);
    grid.position.y = -2.45;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = palette.isLight ? 0.22 : 0.16;
      m.depthWrite = false;
    });
    scene.add(grid);

    // Floating instanced ambient spatial motes for 3D parallax depth
    const moteCount = 96;
    const moteGeo = new THREE.OctahedronGeometry(0.032, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: palette.isLight ? 0.32 : 0.55,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds = [];
    for (let i = 0; i < moteCount; i++) {
      const x = (Math.random() - 0.5) * 18;
      const y = (Math.random() - 0.5) * 9 + 0.5;
      const z = -2 - Math.random() * 14;
      const speed = 0.25 + Math.random() * 0.55;
      const scale = 0.45 + Math.random() * 1.1;
      const phaseOffset = Math.random() * Math.PI * 2;
      moteSeeds.push({ x, y, z, speed, scale, phaseOffset });
      _dummy.position.set(x, y, z);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      motes.setMatrixAt(i, _dummy.matrix);
      _color.set(i % 3 === 0 ? palette.accent2 : palette.accent);
      motes.setColorAt(i, _color);
    }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    motes.computeBoundingSphere();
    scene.add(motes);

    // Stage pivot holds the active device + holographic orbital boot rings + contact shadow
    const stagePivot = new THREE.Group();
    scene.add(stagePivot);

    const ringGroup = new THREE.Group();
    stagePivot.add(ringGroup);

    const ringMat1 = new THREE.MeshBasicMaterial({
      color: palette.accent,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: palette.accent2,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.012, 10, 96), ringMat1);
    ring1.rotation.x = Math.PI * 0.42;
    ring1.rotation.y = 0.22;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.008, 10, 96), ringMat2);
    ring2.rotation.x = Math.PI * 0.55;
    ring2.rotation.z = -0.3;
    ringGroup.add(ring1, ring2);

    // Grounded contact shadow beneath the active device
    let shadowTex = createContactShadowTexture(renderer, palette.shadowColor);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: palette.shadowOpacity,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.7;
    stagePivot.add(shadowPlane);

    // Motion & choreography state
    const state = {
      activeModel: null,
      activeKey: deviceRef.current,
      pendingKey: null,
      swappingOut: false,
      bootProgress: 0, // 0 -> 1 spin-in & assemble
      curX: 0,
      curY: 0.0,
      curScale: 0.2,
      curRotY: -Math.PI * 1.35,
      curRotX: 0.16,
      targetDock: computeDockLayout(initW, initH),
      ringScale: 0.55,
      ringOpacity: 0.55,
      pointerX: 0,
      pointerY: 0,
      scrollNorm: 0,
    };

    function mountModel(key) {
      if (state.activeModel) {
        stagePivot.remove(state.activeModel.group);
        state.activeModel.dispose?.();
        disposeObjectTree(state.activeModel.group);
        state.activeModel = null;
      }
      const builder = DEVICE_BUILDERS[key] || DEVICE_BUILDERS.laptop;
      const built = builder(renderer, themeRef.current);
      stagePivot.add(built.group);
      state.activeModel = built;
      state.activeKey = key;
      state.bootProgress = 0;
      state.curScale = 0.12;
      state.curRotY = built.baseTilt.y - Math.PI * 1.35;
      state.curRotX = built.baseTilt.x + 0.14;
      state.ringScale = 0.45;
      state.ringOpacity = 0.65;
      if (phaseRef.current === 'booting') {
        state.curX = 0;
        state.curY = 0;
      }
    }

    mountModel(deviceRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Expose live imperative controllers (no React re-render teardown)
    controllersRef.current = {
      applyTheme(next) {
        scene.background.set(next.bg);
        scene.fog.color.set(next.fog);
        keyLight.color.set(next.key);
        hemi.color.set(next.fill);
        hemi.groundColor.set(next.bg);
        rim1.color.set(next.rim);
        rim2.color.set(next.rim2);
        gridMats.forEach((m) => {
          m.color.set(next.grid);
          m.opacity = next.isLight ? 0.22 : 0.16;
        });
        ringMat1.color.set(next.accent);
        ringMat2.color.set(next.accent2);
        moteMat.opacity = next.isLight ? 0.32 : 0.55;
        for (let i = 0; i < moteCount; i++) {
          _color.set(i % 3 === 0 ? next.accent2 : next.accent);
          motes.setColorAt(i, _color);
        }
        if (motes.instanceColor) motes.instanceColor.needsUpdate = true;

        shadowMat.opacity = next.shadowOpacity;
        const nextShadow = createContactShadowTexture(renderer, next.shadowColor);
        shadowMat.map = nextShadow;
        shadowMat.needsUpdate = true;
        shadowTex.dispose();
        shadowTex = nextShadow;

        state.activeModel?.applyTheme?.(next);
      },
      onPhaseChange(nextPhase) {
        if (nextPhase === 'booting') {
          state.bootProgress = Math.min(state.bootProgress, 0.25);
          state.ringOpacity = 0.62;
        }
      },
      switchDevice(nextKey) {
        state.pendingKey = nextKey;
        state.swappingOut = true;
      },
    };

    // Subtle pointer parallax & scroll-linked drift
    const onPointerMove = (e) => {
      state.pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      state.pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    const onScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      state.scrollNorm = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
    };
    const onResize = () => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      state.targetDock = computeDockLayout(w, h);
    };
    const onContextLost = (e) => {
      e.preventDefault();
      setFallback(true);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb) {
      const gl = renderer.getContext();
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      // Advance subtle spatial dust motes
      if (!prefersReduced) {
        for (let i = 0; i < moteCount; i++) {
          const s = moteSeeds[i];
          _dummy.position.set(
            s.x + Math.sin(t * s.speed * 0.4 + s.phaseOffset) * 0.25,
            s.y + Math.cos(t * s.speed * 0.55 + s.phaseOffset) * 0.35,
            s.z
          );
          _dummy.rotation.set(t * s.speed * 0.3, t * s.speed * 0.4, 0);
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          motes.setMatrixAt(i, _dummy.matrix);
        }
        motes.instanceMatrix.needsUpdate = true;
      }

      // Spin-out & swap to the next route's 3D device seamlessly
      if (state.swappingOut) {
        state.curScale = THREE.MathUtils.damp(state.curScale, 0.02, 12, dt);
        state.curX = THREE.MathUtils.damp(state.curX, 0, 8, dt);
        state.curRotY += dt * 4.5;
        state.ringScale = THREE.MathUtils.damp(state.ringScale, 0.3, 10, dt);
        state.ringOpacity = THREE.MathUtils.damp(state.ringOpacity, 0.1, 10, dt);
        if (state.curScale < 0.09 && state.pendingKey) {
          const next = state.pendingKey;
          state.pendingKey = null;
          state.swappingOut = false;
          mountModel(next);
        }
      } else {
        const isBooting = phaseRef.current === 'booting';
        state.bootProgress = Math.min(1, state.bootProgress + dt * 1.1);
        const dock = state.targetDock;

        // Target position, scale, and rotation based on boot vs docked phase
        const targetX = isBooting ? 0 : dock.x;
        const floatY = prefersReduced ? 0 : Math.sin(t * 1.05) * 0.085;
        const targetY = isBooting ? 0.05 + floatY * 0.4 : dock.y + floatY + state.scrollNorm * 0.28;
        const targetScale = isBooting ? 1.06 : dock.scale;
        const baseTiltY = state.activeModel?.baseTilt?.y ?? -0.32;
        const baseTiltX = state.activeModel?.baseTilt?.x ?? 0.06;

        const targetRotY = isBooting
          ? baseTiltY + Math.sin(t * 1.2) * 0.35
          : baseTiltY +
            (prefersReduced ? 0 : Math.sin(t * 0.42) * 0.2) +
            state.pointerX * 0.18 +
            state.scrollNorm * 0.55;

        const targetRotX = isBooting
          ? baseTiltX + 0.05
          : baseTiltX + state.pointerY * 0.1;

        const posLambda = isBooting ? 5.2 : 3.4;
        const rotLambda = isBooting ? 3.8 : 4.2;

        state.curX = THREE.MathUtils.damp(state.curX, targetX, posLambda, dt);
        state.curY = THREE.MathUtils.damp(state.curY, targetY, posLambda, dt);
        state.curScale = THREE.MathUtils.damp(state.curScale, targetScale, 4.4, dt);
        state.curRotY = THREE.MathUtils.damp(state.curRotY, targetRotY, rotLambda, dt);
        state.curRotX = THREE.MathUtils.damp(state.curRotX, targetRotX, rotLambda, dt);

        // Orbital rings shine prominently during boot, then become a subtle halo when docked
        const targetRingScale = isBooting ? 1.18 + Math.sin(t * 2.2) * 0.05 : 0.94;
        const targetRingOpacity = isBooting ? (themeRef.current.isLight ? 0.42 : 0.52) : themeRef.current.isLight ? 0.14 : 0.2;
        state.ringScale = THREE.MathUtils.damp(state.ringScale, targetRingScale, 3.8, dt);
        state.ringOpacity = THREE.MathUtils.damp(state.ringOpacity, targetRingOpacity, 3.6, dt);

        // Camera smoothly settles slightly closer on boot for dramatic reveal
        const targetCamZ = isBooting ? dock.camZ - 0.55 : dock.camZ;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 3.4, dt);
      }

      stagePivot.position.set(state.curX, state.curY, 0);
      stagePivot.scale.setScalar(state.curScale);
      if (state.activeModel) {
        state.activeModel.group.rotation.y = state.curRotY;
        state.activeModel.group.rotation.x = state.curRotX;
        state.activeModel.update?.(t, dt);
      }

      // Animate orbital rings
      ringGroup.scale.setScalar(state.ringScale);
      ringMat1.opacity = state.ringOpacity;
      ringMat2.opacity = state.ringOpacity * 0.65;
      if (!prefersReduced) {
        ring1.rotation.z += dt * (phaseRef.current === 'booting' ? 0.9 : 0.25);
        ring2.rotation.y -= dt * (phaseRef.current === 'booting' ? 0.65 : 0.18);
      }

      // Slow receding floor drift
      if (!prefersReduced) {
        grid.position.z = (t * 0.35) % 1;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controllersRef.current = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (state.activeModel) {
        state.activeModel.dispose?.();
        disposeObjectTree(state.activeModel.group);
      }
      shadowTex.dispose();
      envTarget.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return <div className="scene-stage-fallback" aria-hidden="true" />;
  }

  return (
    <div className={`scene-stage phase-${phase}`} aria-hidden="true">
      <div ref={mountRef} className="scene-canvas-host" />
      <div className={`scene-scrim phase-${phase}`} />
    </div>
  );
}

export default SceneStage;

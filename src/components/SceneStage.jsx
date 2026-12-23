import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DEVICE_BUILDERS } from '../three/devices.js';
import { createContactShadowTexture } from '../three/screenTextures.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useSceneState } from '../context/SceneStateContext.jsx';
import { departments, eventPhotos, panel } from '../data/content.js';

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
    return { x: Math.min(1.65, aspect * 1.15), y: 0.14, scale: 0.82, camZ: 6.75 };
  }
  return { x: 2.3, y: 0.16, scale: 0.94, camZ: 6.4 };
}

function isInteractiveTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest(
      'a, button, input, textarea, select, label, form, [role="dialog"], .interactive-dock, .theme-dock, .navbar, .marquee, .boot-overlay'
    )
  );
}

/**
 * Persistent full-viewport interactive Three.js background stage.
 * - During `phase === 'booting'`: device emerges & spins center-stage right behind
 *   the translucent SDC ASCII decoder loader.
 * - During `phase === 'docked'`: device glides to the right side, accepts live
 *   interactive state from SceneStateContext, and lets users drag empty space to orbit.
 */
function SceneStage({ device = 'laptop', phase = 'booting' }) {
  const mountRef = useRef(null);
  const { theme } = useTheme();
  const sceneState = useSceneState();

  const themeRef = useRef(theme.three);
  const phaseRef = useRef(phase);
  const deviceRef = useRef(device);
  const sceneStateRef = useRef(sceneState);
  const photoCacheRef = useRef([]);
  const controllersRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  sceneStateRef.current = sceneState;

  // Preload bundled event photos into cached HTMLImageElements for 3D camera LCD
  useEffect(() => {
    const imgs = eventPhotos.map((p, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (deviceRef.current === 'camera' && sceneStateRef.current.eventPhotoIndex === idx) {
          controllersRef.current?.syncCamera();
        }
      };
      img.src = p.image;
      return img;
    });
    photoCacheRef.current = imgs;
    return () => {
      photoCacheRef.current = [];
    };
  }, []);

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

  // Push interactive state changes directly into the active 3D model
  useEffect(() => {
    controllersRef.current?.syncLaptop();
  }, [sceneState.laptopCode, sceneState.laptopOutput, sceneState.laptopError, sceneState.laptopRunCount, sceneState.laptopLidAngle]);

  useEffect(() => {
    controllersRef.current?.syncCamera(true);
  }, [sceneState.eventPhotoIndex, sceneState.cameraShutterTick]);

  useEffect(() => {
    controllersRef.current?.syncAlgo();
  }, [sceneState.algoType, sceneState.algoRunning, sceneState.algoSpeed, sceneState.algoCommand]);

  useEffect(() => {
    controllersRef.current?.syncServer();
  }, [sceneState.selectedBlade]);

  useEffect(() => {
    controllersRef.current?.syncPanel();
  }, [sceneState.panelTreeView, sceneState.panelTreeScroll]);

  useEffect(() => {
    controllersRef.current?.syncPhone();
  }, [sceneState.joinPreview, sceneState.phoneFlipped]);

  useEffect(() => {
    if (sceneState.viewResetTick === 0) return;
    controllersRef.current?.resetView?.();
  }, [sceneState.viewResetTick]);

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
    scene.fog = new THREE.FogExp2(palette.fog, 0.05);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const layout = computeDockLayout(initW, initH);
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 80);
    camera.position.set(0, 0.9, layout.camZ);
    camera.lookAt(0, 0.1, 0);

    // Balanced 3-point studio lighting + dual accent rims
    const keyLight = new THREE.DirectionalLight(palette.key, 2.35);
    keyLight.position.set(4.5, 6.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(palette.fill, palette.bg, 1.05);
    scene.add(hemi);

    const rim1 = new THREE.DirectionalLight(palette.rim, 2.05);
    rim1.position.set(-5.0, 2.4, -3.6);
    scene.add(rim1);

    const rim2 = new THREE.DirectionalLight(palette.rim2, 1.38);
    rim2.position.set(5.2, 0.6, -2.5);
    scene.add(rim2);

    // Receding perspective floor grid
    const grid = new THREE.GridHelper(38, 38, palette.grid, palette.grid);
    grid.position.y = -2.45;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = palette.isLight ? 0.22 : 0.16;
      m.depthWrite = false;
    });
    scene.add(grid);

    // Floating instanced ambient spatial motes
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

    // Stage pivot holds active device + orbital boot rings + contact shadow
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
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.012, 10, 96), ringMat1);
    ring1.rotation.x = Math.PI * 0.42;
    ring1.rotation.y = 0.22;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.008, 10, 96), ringMat2);
    ring2.rotation.x = Math.PI * 0.55;
    ring2.rotation.z = -0.3;
    ringGroup.add(ring1, ring2);

    let shadowTex = createContactShadowTexture(renderer, palette.shadowColor);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: palette.shadowOpacity,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.72;
    stagePivot.add(shadowPlane);

    const state = {
      activeModel: null,
      activeKey: deviceRef.current,
      pendingKey: null,
      swappingOut: false,
      curX: 0,
      curY: 0,
      curScale: 0.2,
      curRotY: -Math.PI * 1.35,
      curRotX: 0.16,
      dragRotY: 0,
      dragRotX: 0,
      dragPanX: 0,
      dragPanY: 0,
      dragMode: 'orbit', // 'orbit' | 'pan'
      dragging: false,
      lastDragX: 0,
      lastDragY: 0,
      targetDock: computeDockLayout(initW, initH),
      ringScale: 0.55,
      ringOpacity: 0.55,
      pointerX: 0,
      pointerY: 0,
      scrollNorm: 0,
    };

    function getInitialData() {
      const s = sceneStateRef.current;
      const idx = s.eventPhotoIndex || 0;
      const photo = eventPhotos[idx] || eventPhotos[0];
      return {
        laptop: {
          code: s.laptopCode,
          output: s.laptopOutput,
          error: s.laptopError,
          runCount: s.laptopRunCount,
        },
        camera: {
          index: idx,
          total: eventPhotos.length,
          title: photo?.title || 'SDC Events',
          imageEl: photoCacheRef.current[idx] || null,
        },
        algo: {
          type: s.algoType,
          running: s.algoRunning,
          speed: s.algoSpeed,
          commandId: s.algoCommand?.id || 0,
        },
        selectedBlade: s.selectedBlade,
        departments,
        panel: {
          view: s.panelTreeView,
          scroll: s.panelTreeScroll,
          panel,
          departments,
        },
        joinPreview: s.joinPreview,
        phoneFlipped: s.phoneFlipped,
        onAlgoStats: (stats) => {
          sceneStateRef.current.setAlgoStats(stats);
        },
      };
    }

    function mountModel(key) {
      if (state.activeModel) {
        stagePivot.remove(state.activeModel.group);
        state.activeModel.dispose?.();
        disposeObjectTree(state.activeModel.group);
        state.activeModel = null;
      }
      const builder = DEVICE_BUILDERS[key] || DEVICE_BUILDERS.laptop;
      const built = builder(renderer, themeRef.current, getInitialData());
      stagePivot.add(built.group);
      state.activeModel = built;
      state.activeKey = key;
      state.curScale = 0.14;
      state.dragRotY = 0;
      state.dragRotX = 0;
      state.dragPanX = 0;
      state.dragPanY = 0;
      state.curRotY = built.baseTilt.y - Math.PI * 1.3;
      state.curRotX = built.baseTilt.x + 0.14;
      state.ringScale = 0.45;
      state.ringOpacity = 0.65;
      if (phaseRef.current === 'booting') {
        state.curX = 0;
        state.curY = 0;
      }
      // Ensure latest lid angle applied immediately on laptop mount
      built.setLidOffset?.(sceneStateRef.current.laptopLidAngle || 0);
    }

    mountModel(deviceRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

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
          state.ringOpacity = 0.62;
        }
      },
      switchDevice(nextKey) {
        state.pendingKey = nextKey;
        state.swappingOut = true;
      },
      syncLaptop() {
        const s = sceneStateRef.current;
        state.activeModel?.setLaptopState?.({
          code: s.laptopCode,
          output: s.laptopOutput,
          error: s.laptopError,
          runCount: s.laptopRunCount,
        });
        state.activeModel?.setLidOffset?.(s.laptopLidAngle || 0);
      },
      syncCamera(shutter = false) {
        const s = sceneStateRef.current;
        const idx = s.eventPhotoIndex || 0;
        const photo = eventPhotos[idx] || eventPhotos[0];
        state.activeModel?.setPhoto?.({
          index: idx,
          total: eventPhotos.length,
          title: photo?.title || 'SDC Events',
          imageEl: photoCacheRef.current[idx] || null,
        });
        if (shutter) state.activeModel?.triggerShutter?.();
      },
      syncAlgo() {
        const s = sceneStateRef.current;
        state.activeModel?.setAlgoState?.({
          type: s.algoType,
          running: s.algoRunning,
          speed: s.algoSpeed,
          command: s.algoCommand,
        });
      },
      syncServer() {
        state.activeModel?.setSelectedBlade?.(sceneStateRef.current.selectedBlade);
      },
      syncPanel() {
        const s = sceneStateRef.current;
        state.activeModel?.setPanelTree?.({
          view: s.panelTreeView,
          scroll: s.panelTreeScroll,
          panel,
          departments,
        });
      },
      syncPhone() {
        const s = sceneStateRef.current;
        state.activeModel?.setForm?.(s.joinPreview);
        state.activeModel?.setFlipped?.(s.phoneFlipped);
      },
      resetView() {
        state.dragRotX = 0;
        state.dragRotY = 0;
        state.dragPanX = 0;
        state.dragPanY = 0;
      },
    };

    // Subtle pointer parallax, full orbit + movable frame pan, wheel zoom, WASD/Arrow nudge & Escape-to-exit
    const onPointerDown = (e) => {
      if (phaseRef.current === 'booting') return;
      const inspecting = sceneStateRef.current.sceneInspect;
      if (inspecting) {
        if (e.target?.closest?.('.interactive-dock, .theme-dock, [role="dialog"]')) return;
        if (e.button !== 0 && e.button !== 2 && e.button !== 1) return;
      } else {
        if (e.button !== 0 && e.button !== 2 && e.button !== 1) return;
        if (isInteractiveTarget(e.target)) return;
      }
      state.dragging = true;
      const preferred = sceneStateRef.current.sceneDragMode === 'move' ? 'pan' : 'orbit';
      state.dragMode = e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : preferred;
      state.lastDragX = e.clientX;
      state.lastDragY = e.clientY;
    };

    const onPointerMove = (e) => {
      state.pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      state.pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      if (state.dragging) {
        const dx = e.clientX - state.lastDragX;
        const dy = e.clientY - state.lastDragY;
        state.lastDragX = e.clientX;
        state.lastDragY = e.clientY;
        if (state.dragMode === 'pan') {
          const panScale = 0.0068 / Math.max(0.75, sceneStateRef.current.sceneZoom || 1);
          state.dragPanX = THREE.MathUtils.clamp(state.dragPanX + dx * panScale, -5.2, 5.2);
          state.dragPanY = THREE.MathUtils.clamp(state.dragPanY - dy * panScale, -3.2, 3.2);
        } else {
          state.dragRotY += dx * 0.0095;
          state.dragRotX = THREE.MathUtils.clamp(state.dragRotX + dy * 0.0065, -1.05, 1.05);
        }
      }
    };

    const onPointerUp = () => {
      state.dragging = false;
    };

    const onContextMenu = (e) => {
      if (sceneStateRef.current.sceneInspect && !e.target?.closest?.('.interactive-dock, .theme-dock, [role="dialog"]')) {
        e.preventDefault();
      }
    };

    const onWheel = (e) => {
      if (phaseRef.current === 'booting') return;
      const inspecting = sceneStateRef.current.sceneInspect;
      // Plain wheel zooms when inspecting; pinch/Ctrl+wheel zooms anytime without breaking normal page scroll
      if (!inspecting && !e.ctrlKey && !e.metaKey) return;
      if (e.target?.closest?.('.dock-popover, .theme-panel')) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      sceneStateRef.current.adjustZoom(delta);
    };

    const onKeyDown = (e) => {
      const inspecting = sceneStateRef.current.sceneInspect;
      if (e.key === 'Escape' && inspecting) {
        sceneStateRef.current.resetSceneView();
        return;
      }
      if (!inspecting) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const step = 0.28 / Math.max(0.85, sceneStateRef.current.sceneZoom || 1);
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        state.dragPanX = THREE.MathUtils.clamp(state.dragPanX - step, -5.2, 5.2);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        state.dragPanX = THREE.MathUtils.clamp(state.dragPanX + step, -5.2, 5.2);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        state.dragPanY = THREE.MathUtils.clamp(state.dragPanY + step, -3.2, 3.2);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        state.dragPanY = THREE.MathUtils.clamp(state.dragPanY - step, -3.2, 3.2);
      }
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

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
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
        const isInspect = !isBooting && Boolean(sceneStateRef.current.sceneInspect);
        const zoom = isBooting ? 1 : sceneStateRef.current.sceneZoom || 1;
        const dock = state.targetDock;

        // Keep manual tilt and frame position persistent until user hits Reset or switches route
        const zoomCenterBlend = isInspect ? 1 : THREE.MathUtils.clamp((zoom - 1.15) / 0.75, 0, 0.85);
        const floatY = prefersReduced || state.dragging ? 0 : Math.sin(t * 1.15) * (isInspect ? 0.055 : 0.075);
        const targetX = isBooting
          ? 0
          : THREE.MathUtils.lerp(dock.x, 0, zoomCenterBlend) + state.dragPanX;
        const targetY = isBooting
          ? 0.05 + floatY * 0.4
          : isInspect
            ? 0.04 + floatY + state.dragPanY
            : dock.y + floatY + state.scrollNorm * 0.24 + state.dragPanY;
        const targetScale = isBooting ? 1.08 : isInspect ? 1.06 : dock.scale;
        const baseTiltY = state.activeModel?.baseTilt?.y ?? -0.28;
        const baseTiltX = state.activeModel?.baseTilt?.x ?? 0.06;

        const swayY = prefersReduced || state.dragging ? 0 : Math.sin(t * 0.48) * (isInspect ? 0.08 : 0.12);
        const swayX = prefersReduced || state.dragging ? 0 : Math.cos(t * 0.36) * (isInspect ? 0.03 : 0);

        const targetRotY = isBooting
          ? baseTiltY + Math.sin(t * 1.2) * 0.32
          : isInspect
            ? baseTiltY * 0.35 + state.dragRotY + swayY + state.pointerX * 0.08
            : baseTiltY +
              state.dragRotY +
              swayY +
              state.pointerX * 0.14 +
              state.scrollNorm * 0.35;

        const targetRotX = isBooting
          ? baseTiltX + 0.05
          : isInspect
            ? baseTiltX * 0.4 + state.dragRotX + swayX + state.pointerY * 0.06
            : baseTiltX + state.dragRotX + state.pointerY * 0.08;

        const posLambda = isBooting ? 5.2 : state.dragging && state.dragMode === 'pan' ? 16 : isInspect ? 5.2 : 3.6;
        const rotLambda = state.dragging && state.dragMode === 'orbit' ? 16 : isBooting ? 3.8 : 4.8;

        state.curX = THREE.MathUtils.damp(state.curX, targetX, posLambda, dt);
        state.curY = THREE.MathUtils.damp(state.curY, targetY, posLambda, dt);
        state.curScale = THREE.MathUtils.damp(state.curScale, targetScale, 4.8, dt);
        state.curRotY = THREE.MathUtils.damp(state.curRotY, targetRotY, rotLambda, dt);
        state.curRotX = THREE.MathUtils.damp(state.curRotX, targetRotX, rotLambda, dt);

        const targetRingScale = isBooting ? 1.18 + Math.sin(t * 2.2) * 0.05 : isInspect ? 1.22 : 0.94;
        const targetRingOpacity = isBooting
          ? themeRef.current.isLight
            ? 0.42
            : 0.52
          : isInspect
            ? 0.08
            : themeRef.current.isLight
              ? 0.14
              : 0.18;
        state.ringScale = THREE.MathUtils.damp(state.ringScale, targetRingScale, 3.8, dt);
        state.ringOpacity = THREE.MathUtils.damp(state.ringOpacity, targetRingOpacity, 3.6, dt);

        const rawCamZ = isBooting ? dock.camZ - 0.55 : dock.camZ / zoom;
        const targetCamZ = THREE.MathUtils.clamp(rawCamZ, 2.55, 8.6);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5.2, dt);
      }

      stagePivot.position.set(state.curX, state.curY, 0);
      stagePivot.scale.setScalar(state.curScale);
      if (state.activeModel) {
        state.activeModel.group.rotation.y = state.curRotY;
        state.activeModel.group.rotation.x = state.curRotX;
        state.activeModel.update?.(t, dt);
      }

      ringGroup.scale.setScalar(state.ringScale);
      ringMat1.opacity = state.ringOpacity;
      ringMat2.opacity = state.ringOpacity * 0.65;
      if (!prefersReduced) {
        ring1.rotation.z += dt * (phaseRef.current === 'booting' ? 0.9 : 0.24);
        ring2.rotation.y -= dt * (phaseRef.current === 'booting' ? 0.65 : 0.18);
      }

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
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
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
    <div
      className={`scene-stage phase-${phase} ${sceneState.sceneInspect ? 'is-inspect' : ''} ${
        sceneState.sceneDragMode === 'move' ? 'is-move-mode' : ''
      }`}
      aria-hidden="true"
    >
      <div ref={mountRef} className="scene-canvas-host" />
      <div className={`scene-scrim phase-${phase} ${sceneState.sceneInspect ? 'is-inspect' : ''}`} />
    </div>
  );
}

export default SceneStage;

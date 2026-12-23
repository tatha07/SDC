import * as THREE from 'three';
import {
  createAlgoOledBundle,
  createCameraLcdBundle,
  createDeptPodBundle,
  createLaptopScreenBundle,
  createMonitorOrgBundle,
  createPhoneScreenBundle,
  drawAlgoOled,
  drawCameraLcd,
  drawDeptPodScreen,
  drawLaptopScreen,
  drawMonitorOrgTexture,
  drawPhoneScreen,
} from './screenTextures.js';

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeRoundedSlab(w, h, r, depth, material, bevel = 0.03) {
  const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(w, h, r), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeBaseMaterials(palette) {
  const body = new THREE.MeshStandardMaterial({
    color: palette.body,
    metalness: 0.68,
    roughness: 0.34,
  });
  const bodyDark = new THREE.MeshStandardMaterial({
    color: palette.bodyDark,
    metalness: 0.28,
    roughness: 0.68,
  });
  const metal = new THREE.MeshPhysicalMaterial({
    color: palette.metal,
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.38,
    clearcoatRoughness: 0.16,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: '#d4b483',
    metalness: 0.92,
    roughness: 0.24,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.85,
    metalness: 0.25,
    roughness: 0.25,
  });
  const accent2 = new THREE.MeshStandardMaterial({
    color: palette.accent2,
    emissive: palette.accent2,
    emissiveIntensity: 0.78,
    metalness: 0.25,
    roughness: 0.28,
  });
  const sortedMat = new THREE.MeshStandardMaterial({
    color: '#4ade80',
    emissive: '#22c55e',
    emissiveIntensity: 0.65,
    metalness: 0.25,
    roughness: 0.28,
  });
  return { body, bodyDark, metal, brass, accent, accent2, sortedMat };
}

function applyPaletteToBase(mats, palette) {
  mats.body.color.set(palette.body);
  mats.bodyDark.color.set(palette.bodyDark);
  mats.metal.color.set(palette.metal);
  mats.accent.color.set(palette.accent);
  mats.accent.emissive.set(palette.accent);
  mats.accent2.color.set(palette.accent2);
  mats.accent2.emissive.set(palette.accent2);
}

/* --------------------------------------------------------------------------
   HOME — Interactive Developer Ultrabook Laptop (live JS code on 3D screen)
   -------------------------------------------------------------------------- */
export function buildLaptopDevice(renderer, palette, initialData = {}) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  let curPalette = palette;
  let lastScreenState = initialData.laptop || {};
  let lidOffset = 0;

  // Base unibody chassis
  const base = makeRoundedSlab(3.16, 2.12, 0.14, 0.095, mats.metal, 0.032);
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.072;
  group.add(base);

  // Machined corner fasteners on bottom deck corners
  const screwGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.015, 10);
  [
    [-1.4, -0.88],
    [1.4, -0.88],
    [-1.4, 0.88],
    [1.4, 0.88],
  ].forEach(([sx, sz]) => {
    const s = new THREE.Mesh(screwGeo, mats.bodyDark);
    s.position.set(sx, 0.132, sz);
    group.add(s);
  });

  // Speaker grille flank strips
  const spkGeo = new THREE.BoxGeometry(0.14, 0.008, 1.02);
  const spkL = new THREE.Mesh(spkGeo, mats.bodyDark);
  spkL.position.set(-1.46, 0.14, -0.22);
  const spkR = spkL.clone();
  spkR.position.x = 1.46;
  group.add(spkL, spkR);

  // Recessed keyboard deck well
  const deckWell = makeRoundedSlab(2.68, 1.06, 0.06, 0.02, mats.bodyDark, 0.008);
  deckWell.rotation.x = Math.PI / 2;
  deckWell.position.set(0, 0.138, -0.22);
  group.add(deckWell);

  // Sculpted chiclet keys (14 x 5)
  const keyGeo = new THREE.BoxGeometry(0.152, 0.04, 0.148);
  const keyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.5,
    metalness: 0.2,
  });
  const keyCount = 14 * 5;
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, keyCount);
  const dummy = new THREE.Object3D();
  const keyColor = new THREE.Color();
  const highlightKeyIndices = [];
  let idx = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      dummy.position.set(-1.17 + c * 0.18, 0.16, -0.58 + r * 0.182);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      keys.setMatrixAt(idx, dummy.matrix);
      const isHighlight = (r === 2 && c === 13) || (r === 0 && c === 0);
      if (isHighlight) highlightKeyIndices.push(idx);
      keyColor.set(isHighlight ? palette.accent : '#2f2938');
      keys.setColorAt(idx, keyColor);
      idx++;
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  if (keys.instanceColor) keys.instanceColor.needsUpdate = true;
  keys.computeBoundingSphere();
  keys.castShadow = true;
  group.add(keys);

  // Chamfered glass trackpad
  const padFrame = makeRoundedSlab(0.98, 0.62, 0.05, 0.01, mats.bodyDark, 0.004);
  padFrame.rotation.x = Math.PI / 2;
  padFrame.position.set(0, 0.136, 0.62);
  group.add(padFrame);

  const trackpad = makeRoundedSlab(0.92, 0.56, 0.04, 0.012, mats.body, 0.006);
  trackpad.rotation.x = Math.PI / 2;
  trackpad.position.set(0, 0.141, 0.62);
  group.add(trackpad);

  // Rubber feet
  const footGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.036, 16);
  [
    [-1.22, -0.8],
    [1.22, -0.8],
    [-1.22, 0.8],
    [1.22, 0.8],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, mats.bodyDark);
    foot.position.set(fx, 0.018, fz);
    group.add(foot);
  });

  // Glowing side USB-C trim ports
  const portGeo = new THREE.BoxGeometry(0.022, 0.03, 0.28);
  const portL = new THREE.Mesh(portGeo, mats.accent);
  portL.position.set(-1.61, 0.075, -0.32);
  const portR = new THREE.Mesh(portGeo, mats.accent2);
  portR.position.set(1.61, 0.075, -0.32);
  group.add(portL, portR);

  // Hinge barrel
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 2.54, 24), mats.bodyDark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.148, -1.02);
  hinge.castShadow = true;
  group.add(hinge);

  // Articulating lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.148, -1.02);
  lidPivot.rotation.x = -0.3;
  group.add(lidPivot);

  const lid = makeRoundedSlab(3.16, 2.02, 0.12, 0.058, mats.metal, 0.026);
  lid.position.set(0, 1.02, 0);
  lidPivot.add(lid);

  const bezel = makeRoundedSlab(3.0, 1.86, 0.08, 0.014, mats.bodyDark, 0.008);
  bezel.position.set(0, 1.02, 0.045);
  lidPivot.add(bezel);

  // Live interactive IDE canvas screen
  const screenBundle = createLaptopScreenBundle(renderer, palette, lastScreenState);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenBundle.texture });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.78, 1.7), screenMat);
  screen.position.set(0, 1.02, 0.064);
  lidPivot.add(screen);

  // Back lid glowing accent strip
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.085, 0.022), mats.accent);
  backBar.position.set(0, 1.02, -0.058);
  lidPivot.add(backBar);

  // Webcam indicator
  const camDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), mats.accent2);
  camDot.position.set(0, 1.9, 0.064);
  lidPivot.add(camDot);

  group.position.y = -0.78;
  let flashPulse = 0;

  return {
    group,
    label: 'Interactive 3D · Live Code Laptop',
    baseTilt: { x: 0.08, y: -0.28 },
    update(time, dt = 0.016) {
      const targetLid = -0.26 + lidOffset + Math.sin(time * 0.85) * 0.025;
      lidPivot.rotation.x = THREE.MathUtils.damp(lidPivot.rotation.x, targetLid, 6, dt);
      flashPulse = Math.max(0, flashPulse - dt * 2.4);
      backBar.material.emissiveIntensity = 0.72 + flashPulse * 0.9 + Math.sin(time * 1.8) * 0.14;
    },
    setLaptopState(nextState) {
      const prevRun = lastScreenState.runCount;
      lastScreenState = nextState;
      drawLaptopScreen(screenBundle.canvas, curPalette, lastScreenState);
      screenBundle.texture.needsUpdate = true;
      if (nextState.runCount !== prevRun) {
        flashPulse = 1;
      }
    },
    setLidOffset(rad) {
      lidOffset = rad;
    },
    applyTheme(nextPalette) {
      curPalette = nextPalette;
      applyPaletteToBase(mats, nextPalette);
      keyColor.set(nextPalette.accent);
      highlightKeyIndices.forEach((kIdx) => keys.setColorAt(kIdx, keyColor));
      if (keys.instanceColor) keys.instanceColor.needsUpdate = true;
      drawLaptopScreen(screenBundle.canvas, curPalette, lastScreenState);
      screenBundle.texture.needsUpdate = true;
    },
    dispose() {
      screenBundle.texture.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   EVENTS — Mirrorless Cinema Camera with real photo articulating LCD
   -------------------------------------------------------------------------- */
export function buildCameraDevice(renderer, palette, initialData = {}) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  let curPalette = palette;
  let lastPhotoState = initialData.camera || { index: 0, total: 5, title: 'SDC Events', imageEl: null };

  // Main magnesium alloy body
  const body = makeRoundedSlab(2.38, 1.5, 0.16, 0.94, mats.body, 0.042);
  body.position.set(0, 0.8, 0);
  group.add(body);

  // Sculpted textured handgrip
  const grip = makeRoundedSlab(0.6, 1.4, 0.22, 0.5, mats.bodyDark, 0.048);
  grip.position.set(1.06, 0.78, 0.46);
  group.add(grip);

  // Top pentaprism EVF hump
  const evf = makeRoundedSlab(0.94, 0.46, 0.08, 0.7, mats.body, 0.032);
  evf.position.set(-0.08, 1.66, -0.04);
  group.add(evf);

  // Hot-shoe metallic rail + brass electrical contacts
  const shoe = makeRoundedSlab(0.48, 0.08, 0.02, 0.44, mats.metal, 0.01);
  shoe.position.set(-0.08, 1.93, -0.02);
  group.add(shoe);
  const pinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10);
  [-0.08, 0, 0.08].forEach((px) => {
    const pin = new THREE.Mesh(pinGeo, mats.brass);
    pin.position.set(-0.08 + px, 1.98, 0.02);
    group.add(pin);
  });

  // Top machined dials + shutter button
  const modeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 32), mats.metal);
  modeDial.position.set(-0.78, 1.62, -0.08);
  modeDial.castShadow = true;
  group.add(modeDial);

  const shutterRing = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.185, 0.16, 24), mats.accent);
  shutterRing.position.set(0.92, 1.6, 0.22);
  group.add(shutterRing);

  const shutterBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.11, 20), mats.metal);
  shutterBtn.position.set(0.92, 1.72, 0.22);
  group.add(shutterBtn);

  // Multi-element lens barrel
  const lensGroup = new THREE.Group();
  lensGroup.position.set(-0.04, 0.78, 0.5);
  group.add(lensGroup);

  const mountRing = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.14, 36), mats.metal);
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.z = 0.08;
  lensGroup.add(mountRing);

  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.65, 0.54, 36), mats.bodyDark);
  barrel1.rotation.x = Math.PI / 2;
  barrel1.position.z = 0.4;
  barrel1.castShadow = true;
  lensGroup.add(barrel1);

  const accentRing = new THREE.Mesh(new THREE.TorusGeometry(0.635, 0.024, 12, 48), mats.accent);
  accentRing.position.z = 0.64;
  lensGroup.add(accentRing);

  const focusPivot = new THREE.Group();
  focusPivot.position.z = 0.92;
  lensGroup.add(focusPivot);

  const focusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.46, 36), mats.body);
  focusRing.rotation.x = Math.PI / 2;
  focusPivot.add(focusRing);

  const ribGeo = new THREE.BoxGeometry(0.025, 0.03, 0.36);
  const ribs = new THREE.InstancedMesh(ribGeo, mats.metal, 28);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.645, Math.sin(a) * 0.645, 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  ribs.computeBoundingSphere();
  focusPivot.add(ribs);

  const innerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.16, 36), mats.bodyDark);
  innerRim.rotation.x = Math.PI / 2;
  innerRim.position.z = 1.22;
  lensGroup.add(innerRim);

  const innerAccent = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 12, 48), mats.accent2);
  innerAccent.position.z = 1.28;
  lensGroup.add(innerAccent);

  const lensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.38),
    new THREE.MeshPhysicalMaterial({
      color: palette.accent2,
      metalness: 0.28,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.64,
    })
  );
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.z = 0.96;
  lensGroup.add(lensGlass);

  // Larger angled flip-out LCD showing actual event photos
  const lcdPivot = new THREE.Group();
  lcdPivot.position.set(-1.26, 0.78, 0.12);
  lcdPivot.rotation.y = 0.44;
  group.add(lcdPivot);

  const lcdShell = makeRoundedSlab(1.56, 1.06, 0.06, 0.065, mats.bodyDark, 0.02);
  lcdShell.position.set(-0.82, 0, 0);
  lcdPivot.add(lcdShell);

  const lcdBundle = createCameraLcdBundle(renderer, palette, lastPhotoState);
  const lcdMat = new THREE.MeshBasicMaterial({ map: lcdBundle.texture });
  const lcdPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.94), lcdMat);
  lcdPlane.position.set(-0.82, 0, 0.056);
  lcdPivot.add(lcdPlane);

  const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), mats.accent2);
  recLed.position.set(0.88, 1.24, 0.54);
  group.add(recLed);

  group.position.y = -0.82;
  let shutterBounce = 0;

  return {
    group,
    label: 'Interactive 3D · Cinema Camera',
    baseTilt: { x: 0.05, y: -0.26 },
    update(time, dt = 0.016) {
      focusPivot.rotation.z = Math.sin(time * 0.7) * 0.14 + shutterBounce * 0.25;
      lcdPivot.rotation.y = 0.42 + Math.sin(time * 0.8) * 0.04;
      shutterBounce = Math.max(0, shutterBounce - dt * 4.2);
      shutterBtn.position.y = 1.72 - shutterBounce * 0.06;
      recLed.material.emissiveIntensity = 0.65 + shutterBounce * 1.1 + Math.sin(time * 2.8) * 0.25;
    },
    setPhoto(photoState) {
      lastPhotoState = photoState;
      drawCameraLcd(lcdBundle.canvas, curPalette, lastPhotoState);
      lcdBundle.texture.needsUpdate = true;
    },
    triggerShutter() {
      shutterBounce = 1;
    },
    applyTheme(nextPalette) {
      curPalette = nextPalette;
      applyPaletteToBase(mats, nextPalette);
      lensGlass.material.color.set(nextPalette.accent2);
      drawCameraLcd(lcdBundle.canvas, curPalette, lastPhotoState);
      lcdBundle.texture.needsUpdate = true;
    },
    dispose() {
      lcdBundle.texture.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   WORKSHOPS — Interactive 3D Algorithm Visualizer Machine
   -------------------------------------------------------------------------- */
function generateSortSteps(algoType, initialArr) {
  const a = [...initialArr];
  const steps = [];

  if (algoType === 'selection') {
    for (let i = 0; i < a.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < a.length; j++) {
        steps.push({ type: 'compare', i: minIdx, j, label: `Scan min ${a[minIdx]} vs ${a[j]}` });
        if (a[j] < a[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        steps.push({ type: 'swap', i, j: minIdx, label: `Swap ${a[i]} ↔ ${a[minIdx]}` });
      }
      steps.push({ type: 'lock', i, label: `Locked slot ${i + 1}` });
    }
    steps.push({ type: 'lock', i: a.length - 1, label: 'Array sorted' });
  } else if (algoType === 'insertion') {
    steps.push({ type: 'lock', i: 0, label: 'Seed sorted prefix' });
    for (let i = 1; i < a.length; i++) {
      let j = i;
      while (j > 0) {
        steps.push({ type: 'compare', i: j - 1, j, label: `Check ${a[j - 1]} > ${a[j]}` });
        if (a[j - 1] > a[j]) {
          [a[j - 1], a[j]] = [a[j], a[j - 1]];
          steps.push({ type: 'swap', i: j - 1, j, label: `Shift ${a[j - 1]} left` });
          j--;
        } else {
          break;
        }
      }
      steps.push({ type: 'lock', i, label: `Inserted index ${i + 1}` });
    }
  } else {
    // Bubble sort
    for (let i = 0; i < a.length - 1; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        steps.push({ type: 'compare', i: j, j: j + 1, label: `Compare ${a[j]} vs ${a[j + 1]}` });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          steps.push({ type: 'swap', i: j, j: j + 1, label: `Swap ${a[j]} ↔ ${a[j + 1]}` });
        }
      }
      steps.push({ type: 'lock', i: a.length - 1 - i, label: `Bubbled max to #${a.length - i}` });
    }
    steps.push({ type: 'lock', i: 0, label: 'Array sorted' });
  }
  return steps;
}

function makeShuffledValues(count = 10) {
  const arr = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure array isn't accidentally already sorted
  if (arr.every((v, i) => v === i + 1)) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export function buildAlgoDevice(renderer, palette, initialData = {}) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  let curPalette = palette;
  const onStats = initialData.onAlgoStats || null;

  // Anodized plinth pedestal
  const plinth = makeRoundedSlab(3.52, 1.48, 0.14, 0.28, mats.metal, 0.036);
  plinth.rotation.x = Math.PI / 2;
  plinth.position.y = -0.38;
  group.add(plinth);

  const deck = makeRoundedSlab(3.26, 1.24, 0.09, 0.05, mats.bodyDark, 0.015);
  deck.rotation.x = Math.PI / 2;
  deck.position.y = -0.22;
  group.add(deck);

  // Corner machined bolts on plinth
  const boltGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.04, 12);
  [
    [-1.56, -0.56],
    [1.56, -0.56],
    [-1.56, 0.56],
    [1.56, 0.56],
  ].forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(boltGeo, mats.brass);
    bolt.position.set(bx, -0.2, bz);
    group.add(bolt);
  });

  // Front angled OLED telemetry screen
  const oledState = {
    algoType: initialData.algo?.type || 'bubble',
    comparisons: 0,
    swaps: 0,
    sorted: false,
    stepLabel: 'Initialized',
  };
  const oledBundle = createAlgoOledBundle(renderer, palette, oledState);
  const oledFrame = makeRoundedSlab(2.38, 0.84, 0.06, 0.06, mats.body, 0.016);
  oledFrame.position.set(0, -0.44, 0.78);
  oledFrame.rotation.x = -0.34;
  group.add(oledFrame);

  const oledMat = new THREE.MeshBasicMaterial({ map: oledBundle.texture });
  const oled = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.72), oledMat);
  oled.position.set(0, -0.428, 0.822);
  oled.rotation.x = -0.34;
  group.add(oled);

  // 10 3D beveled sorting pillars
  const barCount = 10;
  const barGeo = new THREE.BoxGeometry(0.22, 1.0, 0.28);
  const capGeo = new THREE.BoxGeometry(0.24, 0.045, 0.3);
  const bars = [];
  const barMats = [];
  for (let i = 0; i < barCount; i++) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: palette.body,
      emissive: palette.accent,
      emissiveIntensity: 0.06,
      metalness: 0.48,
      roughness: 0.28,
      clearcoat: 0.55,
    });
    const pillar = new THREE.Group();
    const body = new THREE.Mesh(barGeo, mat);
    body.position.y = 0.5;
    body.castShadow = true;
    const cap = new THREE.Mesh(capGeo, mats.metal);
    cap.position.y = 1.0;
    pillar.add(body, cap);
    group.add(pillar);
    bars.push(pillar);
    barMats.push(mat);
  }

  // Orbiting glowing graph node constellation behind/above the bars
  const nodeGroup = new THREE.Group();
  nodeGroup.position.set(0, 1.48, -0.58);
  group.add(nodeGroup);

  const graphPositions = [
    [-1.1, 0.1, 0],
    [-0.55, 0.42, 0.22],
    [0, -0.1, 0.15],
    [0.62, 0.38, -0.12],
    [1.15, 0.02, 0.08],
    [0.05, 0.55, -0.25],
  ];
  const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
  const nodeMeshes = graphPositions.map(([x, y, z], i) => {
    const m = new THREE.Mesh(nodeGeo, i % 2 === 0 ? mats.accent : mats.accent2);
    m.position.set(x, y, z);
    nodeGroup.add(m);
    return m;
  });

  const edgePairs = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [1, 5],
    [5, 3],
    [0, 2],
  ];
  const edgePts = [];
  edgePairs.forEach(([a, b]) => {
    edgePts.push(...graphPositions[a], ...graphPositions[b]);
  });
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3));
  const edgeMat = new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.45 });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  nodeGroup.add(edges);

  // Subtle side gantry rails framing the machine
  const railGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.65, 16);
  const railL = new THREE.Mesh(railGeo, mats.metal);
  railL.position.set(-1.58, 0.58, -0.35);
  const railR = railL.clone();
  railR.position.x = 1.58;
  group.add(railL, railR);

  // Sorting simulation state
  let values = makeShuffledValues(barCount);
  let barOrder = Array.from({ length: barCount }, (_, i) => i); // slot -> original bar mesh idx
  let algoType = oledState.algoType;
  let running = initialData.algo?.running ?? true;
  let speed = initialData.algo?.speed ?? 1;
  let steps = generateSortSteps(algoType, values);
  let stepPtr = 0;
  let stepAccum = 0;
  let activePair = [-1, -1];
  let activeType = 'idle';
  let lockedSlots = new Set();
  let comparisons = 0;
  let swaps = 0;
  let sorted = false;
  let stepLabel = 'Ready';
  let lastCmdId = initialData.algo?.commandId ?? 0;

  function syncOledAndReport() {
    drawAlgoOled(oledBundle.canvas, curPalette, {
      algoType,
      comparisons,
      swaps,
      sorted,
      stepLabel,
    });
    oledBundle.texture.needsUpdate = true;
    onStats?.({ comparisons, swaps, sorted, stepLabel });
  }

  function resetBars(newArr) {
    values = [...newArr];
    barOrder = Array.from({ length: barCount }, (_, i) => i);
    steps = generateSortSteps(algoType, values);
    stepPtr = 0;
    stepAccum = 0;
    activePair = [-1, -1];
    activeType = 'idle';
    lockedSlots = new Set();
    comparisons = 0;
    swaps = 0;
    sorted = false;
    stepLabel = `Loaded ${algoType} sort`;
    bars.forEach((p, idx) => {
      p.scale.y = 0.25 + (values[idx] / barCount) * 1.48;
      p.position.x = -1.26 + idx * 0.28;
      p.position.y = -0.18;
    });
    syncOledAndReport();
  }

  function executeNextStep() {
    if (stepPtr >= steps.length) {
      sorted = true;
      activePair = [-1, -1];
      activeType = 'sorted';
      stepLabel = 'Sorted · click Shuffle';
      syncOledAndReport();
      return;
    }
    const s = steps[stepPtr++];
    stepLabel = s.label;
    if (s.type === 'compare') {
      comparisons++;
      activePair = [s.i, s.j];
      activeType = 'compare';
    } else if (s.type === 'swap') {
      swaps++;
      [values[s.i], values[s.j]] = [values[s.j], values[s.i]];
      [barOrder[s.i], barOrder[s.j]] = [barOrder[s.j], barOrder[s.i]];
      activePair = [s.i, s.j];
      activeType = 'swap';
    } else if (s.type === 'lock') {
      lockedSlots.add(s.i);
      activePair = [s.i, -1];
      activeType = 'lock';
      if (lockedSlots.size >= barCount) {
        sorted = true;
      }
    }
    syncOledAndReport();
  }

  resetBars(values);
  group.position.y = -0.05;

  return {
    group,
    label: 'Interactive 3D · Algorithm Machine',
    baseTilt: { x: 0.14, y: -0.22 },
    update(time, dt = 0.016) {
      // Advance algorithm step timer
      if (running && !sorted) {
        stepAccum += dt * speed;
        const interval = 0.42;
        if (stepAccum >= interval) {
          stepAccum -= interval;
          executeNextStep();
        }
      }

      // Smoothly position each bar mesh in its current sorted slot and tint by state
      for (let slot = 0; slot < barCount; slot++) {
        const meshIdx = barOrder[slot];
        const pillar = bars[meshIdx];
        const mat = barMats[meshIdx];
        const targetX = -1.26 + slot * 0.28;
        const targetScaleY = 0.26 + (values[slot] / barCount) * 1.48;

        pillar.position.x = THREE.MathUtils.damp(pillar.position.x, targetX, 11, dt);
        pillar.scale.y = THREE.MathUtils.damp(pillar.scale.y, targetScaleY, 10, dt);

        const isActive = activePair[0] === slot || activePair[1] === slot;
        const isLocked = sorted || lockedSlots.has(slot);

        if (isActive && activeType === 'swap') {
          mat.color.set(curPalette.accent2);
          mat.emissive.set(curPalette.accent2);
          mat.emissiveIntensity = 0.85;
          pillar.position.y = THREE.MathUtils.damp(pillar.position.y, -0.06, 12, dt);
        } else if (isActive && activeType === 'compare') {
          mat.color.set(curPalette.accent);
          mat.emissive.set(curPalette.accent);
          mat.emissiveIntensity = 0.72;
          pillar.position.y = THREE.MathUtils.damp(pillar.position.y, -0.1, 12, dt);
        } else if (isLocked) {
          mat.color.set('#34d399');
          mat.emissive.set('#10b981');
          mat.emissiveIntensity = 0.28;
          pillar.position.y = THREE.MathUtils.damp(pillar.position.y, -0.18, 10, dt);
        } else {
          mat.color.set(curPalette.body);
          mat.emissive.set(curPalette.accent);
          mat.emissiveIntensity = 0.08;
          pillar.position.y = THREE.MathUtils.damp(pillar.position.y, -0.18, 10, dt);
        }
      }

      // Gently animate orbiting graph constellation
      nodeGroup.rotation.y = Math.sin(time * 0.45) * 0.25;
      nodeMeshes.forEach((n, i) => {
        n.rotation.y += dt * (0.9 + i * 0.12);
        n.position.y = graphPositions[i][1] + Math.sin(time * 1.4 + i) * 0.06;
      });
    },
    setAlgoState(next) {
      if (next.type && next.type !== algoType) {
        algoType = next.type;
        resetBars(makeShuffledValues(barCount));
      }
      if (typeof next.running === 'boolean') running = next.running;
      if (typeof next.speed === 'number') speed = next.speed;
      if (next.command && next.command.id !== lastCmdId) {
        lastCmdId = next.command.id;
        if (next.command.type === 'shuffle') {
          resetBars(makeShuffledValues(barCount));
        } else if (next.command.type === 'step') {
          running = false;
          executeNextStep();
        } else if (next.command.type === 'reset') {
          resetBars(values);
        }
      }
    },
    applyTheme(nextPalette) {
      curPalette = nextPalette;
      applyPaletteToBase(mats, nextPalette);
      edgeMat.color.set(nextPalette.accent);
      syncOledAndReport();
    },
    dispose() {
      oledBundle.texture.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   DEPARTMENTS — 6-Pod Hexagonal Orbital Department Core
   -------------------------------------------------------------------------- */
export function buildDeptCarouselDevice(renderer, palette, initialData = {}) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  let curPalette = palette;
  const deptList = Array.isArray(initialData.departments) && initialData.departments.length
    ? initialData.departments.slice(0, 6)
    : Array.from({ length: 6 }, (_, i) => ({ name: `Department ${i + 1}`, lead: 'Lead', coleads: [] }));

  let selectedBlade = Math.max(0, Math.min(deptList.length - 1, initialData.selectedBlade ?? 0));

  // Precision CNC hexagonal base pedestal
  const hexBase = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.58, 0.24, 6), mats.metal);
  hexBase.position.y = -0.96;
  hexBase.castShadow = true;
  hexBase.receiveShadow = true;
  group.add(hexBase);

  const hexCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.24, 0.14, 6), mats.bodyDark);
  hexCollar.position.y = -0.78;
  group.add(hexCollar);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.022, 12, 6), mats.accent);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = -0.76;
  group.add(glowRing);

  // Brass corner anchor bolts on hexagonal plinth
  const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const b = new THREE.Mesh(boltGeo, mats.brass);
    b.position.set(Math.cos(a) * 1.32, -0.83, Math.sin(a) * 1.32);
    group.add(b);
  }

  // Central floating crystal prism core + dual counter-rotating gyro rings
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 0.2;
  group.add(coreGroup);

  const corePrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshPhysicalMaterial({
      color: palette.accent,
      emissive: palette.accent,
      emissiveIntensity: 0.72,
      metalness: 0.35,
      roughness: 0.14,
      clearcoat: 1.0,
    })
  );
  coreGroup.add(corePrism);

  const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 12, 64), mats.metal);
  gyroOuter.rotation.x = Math.PI * 0.36;
  coreGroup.add(gyroOuter);

  const gyroInner = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.015, 12, 48), mats.accent2);
  gyroInner.rotation.y = Math.PI * 0.28;
  coreGroup.add(gyroInner);

  // Vertical laser spine linking pedestal to floating core
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 12), mats.accent);
  spine.position.y = -0.3;
  group.add(spine);

  // Rotating 6-pod department carousel
  const carousel = new THREE.Group();
  group.add(carousel);

  const radius = 1.56;
  const pods = [];
  const podBundles = [];
  const conduitMats = [];
  const podLightMats = [];

  deptList.forEach((dept, i) => {
    const angle = (i / deptList.length) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.y = angle;
    carousel.add(arm);

    const podPivot = new THREE.Group();
    podPivot.position.set(0, 0.18, radius);
    arm.add(podPivot);

    // Angled anodized aluminum display pod chassis
    const shell = makeRoundedSlab(1.16, 0.74, 0.06, 0.065, mats.body, 0.018);
    podPivot.add(shell);

    const bezel = makeRoundedSlab(1.08, 0.66, 0.04, 0.016, mats.bodyDark, 0.008);
    bezel.position.z = 0.048;
    podPivot.add(bezel);

    // Holographic CanvasTexture showing department name, lead, and co-leads
    const deptState = {
      index: i,
      name: dept.name,
      lead: dept.lead,
      coleads: dept.coleads || [],
      active: i === selectedBlade,
    };
    const bundle = createDeptPodBundle(renderer, curPalette, deptState);
    const screenMat = new THREE.MeshBasicMaterial({ map: bundle.texture });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.6), screenMat);
    screen.position.z = 0.066;
    podPivot.add(screen);

    // Top active accent bar on each pod
    const topLedMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? palette.accent : palette.accent2,
      emissive: i % 2 === 0 ? palette.accent : palette.accent2,
      emissiveIntensity: i === selectedBlade ? 1.8 : 0.35,
      roughness: 0.25,
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.032, 0.03), topLedMat);
    topBar.position.set(0, 0.4, 0.035);
    podPivot.add(topBar);

    // Curved fiber-optic conduit connecting core hub to pod base
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.74, 0.56),
      new THREE.Vector3(0, -0.45, 1.12),
      new THREE.Vector3(0, -0.15, 1.46),
    ]);
    const conduitMat = new THREE.MeshStandardMaterial({
      color: i === selectedBlade ? palette.accent : palette.bodyDark,
      emissive: palette.accent,
      emissiveIntensity: i === selectedBlade ? 1.1 : 0.08,
      roughness: 0.35,
    });
    const conduit = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.022, 8, false), conduitMat);
    arm.add(conduit);

    pods.push(podPivot);
    podBundles.push({ bundle, dept });
    conduitMats.push(conduitMat);
    podLightMats.push(topLedMat);
  });

  function refreshPods() {
    podBundles.forEach(({ bundle, dept }, i) => {
      drawDeptPodScreen(bundle.canvas, curPalette, {
        index: i,
        name: dept.name,
        lead: dept.lead,
        coleads: dept.coleads || [],
        active: i === selectedBlade,
      });
      bundle.texture.needsUpdate = true;
    });
  }

  let targetCarouselY = -(selectedBlade / deptList.length) * Math.PI * 2;
  group.position.y = 0.08;

  return {
    group,
    label: 'Interactive 3D · Department Orbit Hub',
    baseTilt: { x: 0.14, y: 0 },
    update(time, dt = 0.016) {
      // Smooth shortest-angle rotation to bring selected department pod straight to front
      carousel.rotation.y = THREE.MathUtils.damp(carousel.rotation.y, targetCarouselY, 5.2, dt);

      // Animate central spinning core prism & counter-rotating gyro rings
      corePrism.rotation.y += dt * 0.8;
      corePrism.rotation.x = Math.sin(time * 0.9) * 0.25;
      gyroOuter.rotation.z += dt * 0.55;
      gyroInner.rotation.x -= dt * 0.72;
      coreGroup.position.y = 0.2 + Math.sin(time * 1.4) * 0.06;

      // Highlight and gently pull forward the active department pod
      pods.forEach((pod, i) => {
        const isSel = i === selectedBlade;
        const targetZ = isSel ? radius + 0.3 : radius;
        const targetY = isSel ? 0.28 + Math.sin(time * 1.8) * 0.04 : 0.14 + Math.sin(time * 1.1 + i) * 0.03;
        const targetScale = isSel ? 1.12 : 0.94;
        pod.position.z = THREE.MathUtils.damp(pod.position.z, targetZ, 6.2, dt);
        pod.position.y = THREE.MathUtils.damp(pod.position.y, targetY, 6.2, dt);
        const curS = THREE.MathUtils.damp(pod.scale.x, targetScale, 6.5, dt);
        pod.scale.setScalar(curS);

        conduitMats[i].emissiveIntensity = isSel ? 1.2 + Math.sin(time * 3.5) * 0.35 : 0.06;
        conduitMats[i].color.set(isSel ? curPalette.accent : curPalette.bodyDark);
        podLightMats[i].emissiveIntensity = isSel ? 1.7 + Math.sin(time * 4.0) * 0.3 : 0.28;
      });
    },
    setSelectedBlade(idx) {
      const next = Math.max(0, Math.min(deptList.length - 1, idx));
      if (next === selectedBlade) return;
      selectedBlade = next;
      // Rotate via shortest angular path
      const rawTarget = -(selectedBlade / deptList.length) * Math.PI * 2;
      let diff = rawTarget - targetCarouselY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      targetCarouselY += diff;
      refreshPods();
    },
    applyTheme(nextPalette) {
      curPalette = nextPalette;
      applyPaletteToBase(mats, nextPalette);
      corePrism.material.color.set(nextPalette.accent);
      corePrism.material.emissive.set(nextPalette.accent);
      conduitMats.forEach((m) => m.emissive.set(nextPalette.accent));
      podLightMats.forEach((m, i) => {
        const col = i % 2 === 0 ? nextPalette.accent : nextPalette.accent2;
        m.color.set(col);
        m.emissive.set(col);
      });
      refreshPods();
    },
    dispose() {
      podBundles.forEach(({ bundle }) => bundle.texture.dispose());
    },
  };
}

/* --------------------------------------------------------------------------
   PANEL — Curved Studio Ultrawide Monitor with Deep Pannable Org Tree
   -------------------------------------------------------------------------- */
export function buildUltrawideMonitorDevice(renderer, palette, initialData = {}) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  let curPalette = palette;
  let lastTreeState = initialData.panel || { view: 'full', scroll: 0, panel: [], departments: [] };

  // Machined aluminum base plate
  const basePlate = makeRoundedSlab(1.58, 1.04, 0.14, 0.072, mats.metal, 0.02);
  basePlate.rotation.x = Math.PI / 2;
  basePlate.position.set(0, 0.05, 0);
  group.add(basePlate);

  // Vertical column + VESA yoke
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 1.4, 24), mats.body);
  stand.position.set(0, 0.72, -0.26);
  stand.rotation.x = 0.08;
  stand.castShadow = true;
  group.add(stand);

  const yoke = makeRoundedSlab(0.48, 0.38, 0.06, 0.24, mats.metal, 0.02);
  yoke.position.set(0, 1.36, -0.18);
  group.add(yoke);

  const head = new THREE.Group();
  head.position.set(0, 1.44, -0.02);
  group.add(head);

  const panelShell = makeRoundedSlab(3.62, 1.54, 0.08, 0.085, mats.body, 0.028);
  head.add(panelShell);

  const bezel = makeRoundedSlab(3.5, 1.42, 0.05, 0.018, mats.bodyDark, 0.01);
  bezel.position.z = 0.064;
  head.add(bezel);

  // Live deep org tree screen
  const screenBundle = createMonitorOrgBundle(renderer, palette, lastTreeState);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenBundle.texture });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.34, 1.3), screenMat);
  screen.position.z = 0.088;
  head.add(screen);

  // Rear bias light bar + side accent trims
  const biasBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.065, 0.04), mats.accent);
  biasBar.position.set(0, 0, -0.095);
  head.add(biasBar);

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.03), mats.accent2);
  sideL.position.set(-1.82, 0, 0.04);
  const sideR = sideL.clone();
  sideR.position.x = 1.82;
  head.add(sideL, sideR);

  // Webcam pod on top edge
  const camPod = makeRoundedSlab(0.32, 0.09, 0.03, 0.14, mats.bodyDark, 0.012);
  camPod.position.set(0, 0.81, 0.02);
  head.add(camPod);

  group.position.y = -1.0;

  return {
    group,
    label: 'Interactive 3D · Org Tree Display',
    baseTilt: { x: 0.03, y: -0.18 },
    update(time) {
      head.rotation.x = Math.sin(time * 0.72) * 0.028;
      biasBar.material.emissiveIntensity = 0.78 + Math.sin(time * 1.5) * 0.18;
    },
    setPanelTree(nextState) {
      lastTreeState = { ...lastTreeState, ...nextState };
      drawMonitorOrgTexture(screenBundle.canvas, curPalette, lastTreeState);
      screenBundle.texture.needsUpdate = true;
    },
    applyTheme(nextPalette) {
      curPalette = nextPalette;
      applyPaletteToBase(mats, nextPalette);
      drawMonitorOrgTexture(screenBundle.canvas, curPalette, lastTreeState);
      screenBundle.texture.needsUpdate = true;
    },
    dispose() {
      screenBundle.texture.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   JOIN — Titanium Dev Handheld Smartphone (live form mirror + flip)
   -------------------------------------------------------------------------- */
export function buildHandheldPhoneDevice(renderer, palette, initialData = {}) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  let curPalette = palette;
  let lastFormState = initialData.joinPreview || {};
  let flipped = Boolean(initialData.phoneFlipped);

  const flipPivot = new THREE.Group();
  group.add(flipPivot);

  // Titanium frame
  const body = makeRoundedSlab(1.5, 2.96, 0.24, 0.18, mats.metal, 0.032);
  body.position.set(0, 1.48, 0);
  flipPivot.add(body);

  // Subtle side antenna band slits
  const bandGeo = new THREE.BoxGeometry(1.58, 0.025, 0.16);
  [0.52, 2.44].forEach((by) => {
    const band = new THREE.Mesh(bandGeo, mats.bodyDark);
    band.position.set(0, by, 0);
    flipPivot.add(band);
  });

  // Front glass bezel
  const frontBezel = makeRoundedSlab(1.4, 2.86, 0.2, 0.02, mats.bodyDark, 0.01);
  frontBezel.position.set(0, 1.48, 0.118);
  flipPivot.add(frontBezel);

  // Live form screen texture
  const screenBundle = createPhoneScreenBundle(renderer, palette, lastFormState);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenBundle.texture });
  const screenShape = createRoundedRectShape(1.32, 2.76, 0.16);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 16);
  const pos = screenGeo.attributes.position;
  const uvs = [];
  for (let i = 0; i < pos.count; i++) {
    uvs.push((pos.getX(i) + 0.66) / 1.32, (pos.getY(i) + 1.38) / 2.76);
  }
  screenGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, 1.48, 0.14);
  flipPivot.add(screen);

  // Rear frosted glass + camera island
  const backPlate = makeRoundedSlab(1.4, 2.86, 0.2, 0.02, mats.body, 0.01);
  backPlate.position.set(0, 1.48, -0.118);
  flipPivot.add(backPlate);

  const island = makeRoundedSlab(0.66, 0.66, 0.13, 0.06, mats.bodyDark, 0.018);
  island.position.set(-0.28, 2.4, -0.164);
  flipPivot.add(island);

  // Triple camera lenses + optical glass caps
  const ringGeo = new THREE.CylinderGeometry(0.118, 0.125, 0.055, 24);
  const capGlassGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.012, 24);
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: palette.accent2,
    roughness: 0.05,
    metalness: 0.3,
    clearcoat: 1.0,
  });
  [
    [-0.41, 2.55],
    [-0.41, 2.25],
    [-0.14, 2.4],
  ].forEach(([lx, ly], i) => {
    const lens = new THREE.Mesh(ringGeo, i === 0 ? mats.accent : mats.metal);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, ly, -0.2);
    const cap = new THREE.Mesh(capGlassGeo, lensGlassMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(lx, ly, -0.228);
    flipPivot.add(lens, cap);
  });

  // Side tactile buttons
  const power = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.34, 0.062), mats.accent);
  power.position.set(0.78, 1.88, 0);
  const volUp = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.062), mats.bodyDark);
  volUp.position.set(-0.78, 2.02, 0);
  const volDn = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.062), mats.bodyDark);
  volDn.position.set(-0.78, 1.66, 0);
  flipPivot.add(power, volUp, volDn);

  group.position.y = -1.48;

  return {
    group,
    label: 'Interactive 3D · Dev Handheld',
    baseTilt: { x: 0.04, y: -0.3 },
    update(time, dt = 0.016) {
      const targetFlip = flipped ? Math.PI : 0;
      flipPivot.rotation.y = THREE.MathUtils.damp(flipPivot.rotation.y, targetFlip, 6.2, dt);
      group.rotation.z = Math.sin(time * 0.85) * 0.024;
    },
    setForm(nextForm) {
      lastFormState = nextForm;
      drawPhoneScreen(screenBundle.canvas, curPalette, lastFormState);
      screenBundle.texture.needsUpdate = true;
    },
    setFlipped(val) {
      flipped = Boolean(val);
    },
    applyTheme(nextPalette) {
      curPalette = nextPalette;
      applyPaletteToBase(mats, nextPalette);
      lensGlassMat.color.set(nextPalette.accent2);
      drawPhoneScreen(screenBundle.canvas, curPalette, lastFormState);
      screenBundle.texture.needsUpdate = true;
    },
    dispose() {
      screenBundle.texture.dispose();
    },
  };
}

export const DEVICE_BUILDERS = {
  laptop: buildLaptopDevice,
  camera: buildCameraDevice,
  algo: buildAlgoDevice,
  server: buildDeptCarouselDevice,
  monitor: buildUltrawideMonitorDevice,
  phone: buildHandheldPhoneDevice,
};

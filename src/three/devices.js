import * as THREE from 'three';
import {
  createCameraLcdTexture,
  createLaptopScreenTexture,
  createMonitorOrgTexture,
  createPhoneScreenTexture,
  createSynthOledTexture,
  createVentGrilleTexture,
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
    metalness: 0.65,
    roughness: 0.36,
  });
  const bodyDark = new THREE.MeshStandardMaterial({
    color: palette.bodyDark,
    metalness: 0.25,
    roughness: 0.72,
  });
  const metal = new THREE.MeshPhysicalMaterial({
    color: palette.metal,
    metalness: 0.94,
    roughness: 0.2,
    clearcoat: 0.3,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.85,
    metalness: 0.25,
    roughness: 0.28,
  });
  const accent2 = new THREE.MeshStandardMaterial({
    color: palette.accent2,
    emissive: palette.accent2,
    emissiveIntensity: 0.75,
    metalness: 0.25,
    roughness: 0.3,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 0.08,
    roughness: 0.06,
    transparent: true,
    opacity: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  return { body, bodyDark, metal, accent, accent2, glass };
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
   HOME — Developer Ultrabook Laptop
   -------------------------------------------------------------------------- */
export function buildLaptopDevice(renderer, palette) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  const disposables = [];

  // Base chassis
  const base = makeRoundedSlab(3.1, 2.08, 0.14, 0.09, mats.metal, 0.03);
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.07;
  group.add(base);

  // Recessed keyboard deck well
  const deckWell = makeRoundedSlab(2.74, 1.05, 0.06, 0.02, mats.bodyDark, 0.008);
  deckWell.rotation.x = Math.PI / 2;
  deckWell.position.set(0, 0.135, -0.22);
  group.add(deckWell);

  // Instanced sculpted chiclet keys (14 x 5 = 70 keys)
  const keyGeo = new THREE.BoxGeometry(0.155, 0.038, 0.15);
  const keyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.52,
    metalness: 0.18,
  });
  const keyCount = 14 * 5;
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, keyCount);
  const dummy = new THREE.Object3D();
  const keyColor = new THREE.Color();
  const highlightKeyIndices = [];
  let idx = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      dummy.position.set(-1.19 + c * 0.183, 0.158, -0.58 + r * 0.182);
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

  // Trackpad
  const trackpad = makeRoundedSlab(0.92, 0.58, 0.04, 0.012, mats.body, 0.006);
  trackpad.rotation.x = Math.PI / 2;
  trackpad.position.set(0, 0.138, 0.62);
  group.add(trackpad);

  // Rubber feet
  const footGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.035, 16);
  [[-1.2, -0.78], [1.2, -0.78], [-1.2, 0.78], [1.2, 0.78]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, mats.bodyDark);
    foot.position.set(fx, 0.018, fz);
    group.add(foot);
  });

  // Side accent light bars (USB-C / trim)
  const portGeo = new THREE.BoxGeometry(0.02, 0.03, 0.24);
  const portL = new THREE.Mesh(portGeo, mats.accent);
  portL.position.set(-1.58, 0.075, -0.3);
  const portR = new THREE.Mesh(portGeo, mats.accent2);
  portR.position.set(1.58, 0.075, -0.3);
  group.add(portL, portR);

  // Hinge cylinder
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.5, 20), mats.bodyDark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.145, -1.0);
  hinge.castShadow = true;
  group.add(hinge);

  // Articulating lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.145, -1.0);
  lidPivot.rotation.x = -0.34;
  group.add(lidPivot);

  // Lid aluminum shell
  const lid = makeRoundedSlab(3.1, 1.98, 0.12, 0.055, mats.metal, 0.025);
  lid.position.set(0, 1.0, 0);
  lidPivot.add(lid);

  // Dark bezel glass frame
  const bezel = makeRoundedSlab(2.96, 1.84, 0.08, 0.014, mats.bodyDark, 0.008);
  bezel.position.set(0, 1.0, 0.044);
  lidPivot.add(bezel);

  // Live IDE Screen canvas texture
  let screenTex = createLaptopScreenTexture(renderer, palette);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 1.66), screenMat);
  screen.position.set(0, 1.0, 0.062);
  lidPivot.add(screen);

  // Back lid glowing SDC bar accent
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.02), mats.accent);
  backBar.position.set(0, 1.0, -0.055);
  lidPivot.add(backBar);

  // Subtle camera pill on bezel
  const camDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), mats.accent2);
  camDot.position.set(0, 1.87, 0.062);
  lidPivot.add(camDot);

  // Center vertically
  group.position.y = -0.75;
  disposables.push(keyGeo, keyMat, footGeo, portGeo, screenMat);

  return {
    group,
    label: 'Interactive 3D · Developer Ultrabook',
    cameraPos: [0.6, 1.55, 5.2],
    targetY: 0.1,
    baseTilt: { x: 0.08, y: -0.32 },
    update(time) {
      lidPivot.rotation.x = -0.32 + Math.sin(time * 0.9) * 0.045;
      backBar.material.emissiveIntensity = 0.7 + Math.sin(time * 1.8) * 0.2;
    },
    applyTheme(nextPalette) {
      applyPaletteToBase(mats, nextPalette);
      keyColor.set(nextPalette.accent);
      highlightKeyIndices.forEach((kIdx) => keys.setColorAt(kIdx, keyColor));
      if (keys.instanceColor) keys.instanceColor.needsUpdate = true;
      const nextTex = createLaptopScreenTexture(renderer, nextPalette);
      screenMat.map = nextTex;
      screenMat.needsUpdate = true;
      screenTex.dispose();
      screenTex = nextTex;
    },
    dispose() {
      screenTex.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}

/* --------------------------------------------------------------------------
   EVENTS — Mirrorless Cinema Camera
   -------------------------------------------------------------------------- */
export function buildCameraDevice(renderer, palette) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);

  // Main magnesium body
  const body = makeRoundedSlab(2.35, 1.48, 0.16, 0.92, mats.body, 0.04);
  body.position.set(0, 0.8, 0);
  group.add(body);

  // Sculpted handgrip on right
  const grip = makeRoundedSlab(0.58, 1.38, 0.22, 0.48, mats.bodyDark, 0.045);
  grip.position.set(1.06, 0.78, 0.46);
  group.add(grip);

  // Top EVF pentaprism hump
  const evf = makeRoundedSlab(0.92, 0.44, 0.08, 0.68, mats.body, 0.03);
  evf.position.set(-0.08, 1.66, -0.04);
  group.add(evf);

  // Hot-shoe metallic rail
  const shoe = makeRoundedSlab(0.46, 0.08, 0.02, 0.42, mats.metal, 0.01);
  shoe.position.set(-0.08, 1.92, -0.02);
  group.add(shoe);

  // Top machined dials
  const dialGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.2, 28);
  const modeDial = new THREE.Mesh(dialGeo, mats.metal);
  modeDial.position.set(-0.78, 1.62, -0.08);
  modeDial.castShadow = true;
  group.add(modeDial);

  const shutterRing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 24), mats.accent);
  shutterRing.position.set(0.92, 1.6, 0.22);
  group.add(shutterRing);

  const shutterBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 20), mats.metal);
  shutterBtn.position.set(0.92, 1.72, 0.22);
  group.add(shutterBtn);

  // Multi-element lens barrel assembly
  const lensGroup = new THREE.Group();
  lensGroup.position.set(-0.05, 0.78, 0.5);
  group.add(lensGroup);

  const mountRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 36), mats.metal);
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.z = 0.08;
  lensGroup.add(mountRing);

  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.54, 36), mats.bodyDark);
  barrel1.rotation.x = Math.PI / 2;
  barrel1.position.z = 0.4;
  barrel1.castShadow = true;
  lensGroup.add(barrel1);

  const accentRing = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.025, 12, 48), mats.accent);
  accentRing.position.z = 0.64;
  lensGroup.add(accentRing);

  const focusPivot = new THREE.Group();
  focusPivot.position.z = 0.92;
  lensGroup.add(focusPivot);

  const focusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.46, 36), mats.body);
  focusRing.rotation.x = Math.PI / 2;
  focusPivot.add(focusRing);

  // Ribbed focus grip markers via InstancedMesh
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

  // Front inner barrel & optical glass element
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
      metalness: 0.25,
      roughness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    })
  );
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.z = 0.96;
  lensGroup.add(lensGlass);

  // Articulated side LCD screen showing viewfinder texture
  const lcdPivot = new THREE.Group();
  lcdPivot.position.set(-1.24, 0.78, 0.05);
  lcdPivot.rotation.y = 0.36;
  group.add(lcdPivot);

  const lcdShell = makeRoundedSlab(1.18, 0.82, 0.05, 0.06, mats.bodyDark, 0.018);
  lcdShell.position.set(-0.62, 0, 0);
  lcdPivot.add(lcdShell);

  let lcdTex = createCameraLcdTexture(renderer, palette);
  const lcdMat = new THREE.MeshBasicMaterial({ map: lcdTex });
  const lcdPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.7), lcdMat);
  lcdPlane.position.set(-0.62, 0, 0.052);
  lcdPivot.add(lcdPlane);

  // Recording LED indicator
  const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), mats.accent);
  recLed.position.set(0.88, 1.24, 0.52);
  group.add(recLed);

  group.position.y = -0.85;

  return {
    group,
    label: 'Interactive 3D · Cinema Camera',
    cameraPos: [0.55, 1.35, 5.2],
    targetY: 0.05,
    baseTilt: { x: 0.05, y: -0.35 },
    update(time) {
      focusPivot.rotation.z = Math.sin(time * 0.7) * 0.16;
      lcdPivot.rotation.y = 0.34 + Math.sin(time * 0.9) * 0.06;
      recLed.material.emissiveIntensity = 0.65 + Math.sin(time * 3.0) * 0.4;
    },
    applyTheme(nextPalette) {
      applyPaletteToBase(mats, nextPalette);
      lensGlass.material.color.set(nextPalette.accent2);
      const nextTex = createCameraLcdTexture(renderer, nextPalette);
      lcdMat.map = nextTex;
      lcdMat.needsUpdate = true;
      lcdTex.dispose();
      lcdTex = nextTex;
    },
    dispose() {
      lcdTex.dispose();
      lcdMat.dispose();
      lensGlass.material.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   WORKSHOPS — Modular Macro Synth Deck
   -------------------------------------------------------------------------- */
export function buildSynthDeckDevice(renderer, palette) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);

  const deckPivot = new THREE.Group();
  deckPivot.rotation.x = 0.42;
  group.add(deckPivot);

  // Angled aluminum enclosure
  const chassis = makeRoundedSlab(3.3, 1.9, 0.12, 0.34, mats.metal, 0.035);
  chassis.position.set(0, 0, 0);
  deckPivot.add(chassis);

  // Dark rubberized side cheeks
  const cheekL = makeRoundedSlab(0.18, 2.02, 0.08, 0.44, mats.bodyDark, 0.025);
  cheekL.position.set(-1.74, 0, 0.02);
  const cheekR = cheekL.clone();
  cheekR.position.x = 1.74;
  deckPivot.add(cheekL, cheekR);

  // Top face recessed bezel
  const face = makeRoundedSlab(3.0, 1.62, 0.07, 0.02, mats.bodyDark, 0.01);
  face.position.set(0, 0, 0.195);
  deckPivot.add(face);

  // OLED waveform display
  let oledTex = createSynthOledTexture(renderer, palette);
  const oledMat = new THREE.MeshBasicMaterial({ map: oledTex });
  const oled = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.72), oledMat);
  oled.position.set(-0.5, 0.34, 0.222);
  deckPivot.add(oled);

  // 4 rotary machined encoders
  const knobGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.22, 24);
  const capGeo = new THREE.BoxGeometry(0.035, 0.04, 0.11);
  const knobs = [];
  for (let i = 0; i < 4; i++) {
    const kGroup = new THREE.Group();
    const x = 0.65 + (i % 2) * 0.52;
    const y = 0.54 - Math.floor(i / 2) * 0.44;
    kGroup.position.set(x, y, 0.26);
    const body = new THREE.Mesh(knobGeo, i % 2 === 0 ? mats.body : mats.metal);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    const tick = new THREE.Mesh(capGeo, i % 2 === 0 ? mats.accent : mats.accent2);
    tick.position.set(0, 0.08, 0.095);
    kGroup.add(body, tick);
    deckPivot.add(kGroup);
    knobs.push(kGroup);
  }

  // Instanced glowing tactile macro pads (8 x 2 = 16 pads)
  const padGeo = new THREE.BoxGeometry(0.29, 0.26, 0.09);
  const padMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.42,
    metalness: 0.22,
    emissive: palette.accent,
    emissiveIntensity: 0.08,
  });
  const pads = new THREE.InstancedMesh(padGeo, padMat, 16);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const accent1Pads = [];
  const accent2Pads = [];
  let idx = 0;
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 8; col++) {
      dummy.position.set(-1.24 + col * 0.355, -0.26 - r * 0.33, 0.24);
      dummy.updateMatrix();
      pads.setMatrixAt(idx, dummy.matrix);
      if (col % 4 === 0 && r === 0) {
        c.set(palette.accent);
        accent1Pads.push(idx);
      } else if (col === 5 && r === 1) {
        c.set(palette.accent2);
        accent2Pads.push(idx);
      } else {
        c.set('#3a3245');
      }
      pads.setColorAt(idx, c);
      idx++;
    }
  }
  pads.instanceMatrix.needsUpdate = true;
  if (pads.instanceColor) pads.instanceColor.needsUpdate = true;
  pads.computeBoundingSphere();
  deckPivot.add(pads);

  // Subtle top LED rail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.035, 0.035), mats.accent);
  rail.position.set(0, 0.8, 0.21);
  deckPivot.add(rail);

  group.position.y = -0.1;

  return {
    group,
    label: 'Interactive 3D · Modular Lab Deck',
    cameraPos: [0.35, 1.5, 5.0],
    targetY: -0.05,
    baseTilt: { x: 0.05, y: -0.24 },
    update(time) {
      knobs.forEach((k, i) => {
        k.rotation.z = Math.sin(time * (0.9 + i * 0.25) + i) * 0.65;
      });
    },
    applyTheme(nextPalette) {
      applyPaletteToBase(mats, nextPalette);
      padMat.emissive.set(nextPalette.accent);
      c.set(nextPalette.accent);
      accent1Pads.forEach((pIdx) => pads.setColorAt(pIdx, c));
      c.set(nextPalette.accent2);
      accent2Pads.forEach((pIdx) => pads.setColorAt(pIdx, c));
      if (pads.instanceColor) pads.instanceColor.needsUpdate = true;
      const nextTex = createSynthOledTexture(renderer, nextPalette);
      oledMat.map = nextTex;
      oledMat.needsUpdate = true;
      oledTex.dispose();
      oledTex = nextTex;
    },
    dispose() {
      oledTex.dispose();
      oledMat.dispose();
      padMat.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   DEPARTMENTS — Precision Server Blade Cube
   -------------------------------------------------------------------------- */
export function buildServerRackDevice(renderer, palette) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);
  const grilleTex = createVentGrilleTexture(renderer);
  const grilleMat = new THREE.MeshStandardMaterial({
    map: grilleTex,
    metalness: 0.55,
    roughness: 0.45,
  });

  // Outer anodized tower frame
  const tower = makeRoundedSlab(2.08, 2.55, 0.14, 1.85, mats.body, 0.04);
  tower.position.set(0, 1.28, 0);
  group.add(tower);

  // Top heatsink crown
  const crown = makeRoundedSlab(1.88, 0.14, 0.08, 1.65, mats.metal, 0.02);
  crown.position.set(0, 2.64, 0);
  group.add(crown);

  // 4 stacked hot-swap blade modules
  const ledGeo = new THREE.BoxGeometry(0.08, 0.04, 0.04);
  const ledMeshes = [];
  for (let i = 0; i < 4; i++) {
    const y = 0.48 + i * 0.55;
    const face = makeRoundedSlab(1.82, 0.44, 0.04, 0.08, mats.bodyDark, 0.015);
    face.position.set(0, y, 0.94);
    group.add(face);

    const vent = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.28), grilleMat);
    vent.position.set(-0.22, y, 0.996);
    group.add(vent);

    // Machined blade pull handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12), mats.metal);
    handle.position.set(0.68, y, 1.03);
    group.add(handle);

    // Two LEDs per blade
    const l1 = new THREE.Mesh(ledGeo, i % 2 === 0 ? mats.accent : mats.accent2);
    l1.position.set(0.46, y + 0.07, 1.0);
    const l2 = new THREE.Mesh(ledGeo, mats.metal);
    l2.position.set(0.46, y - 0.05, 1.0);
    group.add(l1, l2);
    ledMeshes.push(l1);
  }

  // Braided fiber patch cables on the right front side using TubeGeometry
  const curve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 2.13, 1.02),
    new THREE.Vector3(1.18, 1.98, 1.15),
    new THREE.Vector3(1.22, 1.25, 0.95),
    new THREE.Vector3(0.46, 1.03, 1.02),
  ]);
  const cable1 = new THREE.Mesh(new THREE.TubeGeometry(curve1, 32, 0.036, 10, false), mats.accent);
  const curve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 1.58, 1.02),
    new THREE.Vector3(1.28, 1.42, 0.8),
    new THREE.Vector3(1.26, 0.7, 0.82),
    new THREE.Vector3(0.46, 0.48, 1.02),
  ]);
  const cable2 = new THREE.Mesh(new THREE.TubeGeometry(curve2, 32, 0.032, 10, false), mats.accent2);
  group.add(cable1, cable2);

  // Side accent vertical ribs
  const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 0.14), mats.accent);
  sideRail.position.set(-1.07, 1.28, 0.65);
  group.add(sideRail);

  group.position.y = -1.25;

  return {
    group,
    label: 'Interactive 3D · Modular Server Node',
    cameraPos: [0.8, 1.15, 5.2],
    targetY: 0.05,
    baseTilt: { x: 0.04, y: -0.45 },
    update(time) {
      ledMeshes.forEach((led, i) => {
        led.scale.x = 0.85 + Math.sin(time * 2.4 + i * 1.4) * 0.25;
      });
    },
    applyTheme(nextPalette) {
      applyPaletteToBase(mats, nextPalette);
    },
    dispose() {
      grilleTex.dispose();
      grilleMat.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   PANEL — Curved Studio Ultrawide Monitor
   -------------------------------------------------------------------------- */
export function buildUltrawideMonitorDevice(renderer, palette) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);

  // Heavy machined base plate
  const basePlate = makeRoundedSlab(1.55, 1.02, 0.14, 0.07, mats.metal, 0.02);
  basePlate.rotation.x = Math.PI / 2;
  basePlate.position.set(0, 0.05, 0);
  group.add(basePlate);

  // Ergonomic vertical column
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.38, 24), mats.body);
  stand.position.set(0, 0.72, -0.26);
  stand.rotation.x = 0.08;
  stand.castShadow = true;
  group.add(stand);

  // Arm yoke
  const yoke = makeRoundedSlab(0.46, 0.36, 0.06, 0.22, mats.metal, 0.02);
  yoke.position.set(0, 1.34, -0.18);
  group.add(yoke);

  // Display pivot
  const head = new THREE.Group();
  head.position.set(0, 1.42, -0.02);
  group.add(head);

  // Ultrawide slim housing
  const panelShell = makeRoundedSlab(3.55, 1.48, 0.08, 0.08, mats.body, 0.028);
  head.add(panelShell);

  // Glass bezel
  const bezel = makeRoundedSlab(3.44, 1.36, 0.05, 0.018, mats.bodyDark, 0.01);
  bezel.position.z = 0.062;
  head.add(bezel);

  // Live org chart canvas screen
  let screenTex = createMonitorOrgTexture(renderer, palette);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 1.24), screenMat);
  screen.position.z = 0.084;
  head.add(screen);

  // Ambient bias-light bar behind monitor
  const biasBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.04), mats.accent);
  biasBar.position.set(0, 0, -0.09);
  head.add(biasBar);

  // Subtle webcam sensor pod on top edge
  const camPod = makeRoundedSlab(0.32, 0.09, 0.03, 0.14, mats.bodyDark, 0.012);
  camPod.position.set(0, 0.78, 0.02);
  head.add(camPod);

  group.position.y = -1.0;

  return {
    group,
    label: 'Interactive 3D · Studio Display',
    cameraPos: [0.45, 0.85, 5.1],
    targetY: 0.15,
    baseTilt: { x: 0.03, y: -0.22 },
    update(time) {
      head.rotation.x = Math.sin(time * 0.75) * 0.035;
      biasBar.material.emissiveIntensity = 0.75 + Math.sin(time * 1.5) * 0.2;
    },
    applyTheme(nextPalette) {
      applyPaletteToBase(mats, nextPalette);
      const nextTex = createMonitorOrgTexture(renderer, nextPalette);
      screenMat.map = nextTex;
      screenMat.needsUpdate = true;
      screenTex.dispose();
      screenTex = nextTex;
    },
    dispose() {
      screenTex.dispose();
      screenMat.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   JOIN — Titanium Dev Handheld Smartphone
   -------------------------------------------------------------------------- */
export function buildHandheldPhoneDevice(renderer, palette) {
  const group = new THREE.Group();
  const mats = makeBaseMaterials(palette);

  // Titanium frame
  const body = makeRoundedSlab(1.48, 2.94, 0.24, 0.18, mats.metal, 0.03);
  body.position.set(0, 1.48, 0);
  group.add(body);

  // Front glass bezel
  const frontBezel = makeRoundedSlab(1.38, 2.84, 0.2, 0.02, mats.bodyDark, 0.01);
  frontBezel.position.set(0, 1.48, 0.116);
  group.add(frontBezel);

  // Live PR/application screen texture
  let screenTex = createPhoneScreenTexture(renderer, palette);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screenShape = createRoundedRectShape(1.3, 2.74, 0.16);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 16);
  // Normalize UVs to [0, 1]
  const pos = screenGeo.attributes.position;
  const uvs = [];
  for (let i = 0; i < pos.count; i++) {
    uvs.push((pos.getX(i) + 0.65) / 1.3, (pos.getY(i) + 1.37) / 2.74);
  }
  screenGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, 1.48, 0.138);
  group.add(screen);

  // Rear frosted glass + camera island
  const backPlate = makeRoundedSlab(1.38, 2.84, 0.2, 0.02, mats.body, 0.01);
  backPlate.position.set(0, 1.48, -0.116);
  group.add(backPlate);

  const island = makeRoundedSlab(0.62, 0.62, 0.12, 0.055, mats.bodyDark, 0.015);
  island.position.set(-0.28, 2.4, -0.16);
  group.add(island);

  // Triple camera lenses
  const ringGeo = new THREE.CylinderGeometry(0.115, 0.12, 0.05, 24);
  [[-0.4, 2.54], [-0.4, 2.26], [-0.15, 2.4]].forEach(([lx, ly], i) => {
    const lens = new THREE.Mesh(ringGeo, i === 0 ? mats.accent : mats.metal);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, ly, -0.2);
    group.add(lens);
  });

  // Side tactile buttons
  const btnGeo = new THREE.BoxGeometry(0.04, 0.34, 0.06);
  const power = new THREE.Mesh(btnGeo, mats.accent);
  power.position.set(0.77, 1.88, 0);
  const volUp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.06), mats.bodyDark);
  volUp.position.set(-0.77, 2.02, 0);
  const volDn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.06), mats.bodyDark);
  volDn.position.set(-0.77, 1.66, 0);
  group.add(power, volUp, volDn);

  group.position.y = -1.48;

  return {
    group,
    label: 'Interactive 3D · Dev Handheld',
    cameraPos: [0.65, 0.65, 4.9],
    targetY: 0.0,
    baseTilt: { x: 0.04, y: -0.34 },
    update(time) {
      group.rotation.z = Math.sin(time * 0.85) * 0.03;
    },
    applyTheme(nextPalette) {
      applyPaletteToBase(mats, nextPalette);
      const nextTex = createPhoneScreenTexture(renderer, nextPalette);
      screenMat.map = nextTex;
      screenMat.needsUpdate = true;
      screenTex.dispose();
      screenTex = nextTex;
    },
    dispose() {
      screenTex.dispose();
      screenGeo.dispose();
      screenMat.dispose();
    },
  };
}

export const DEVICE_BUILDERS = {
  laptop: buildLaptopDevice,
  camera: buildCameraDevice,
  synth: buildSynthDeckDevice,
  server: buildServerRackDevice,
  monitor: buildUltrawideMonitorDevice,
  phone: buildHandheldPhoneDevice,
};

import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, renderer, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function createContactShadowTexture(renderer, color = '#040207') {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, color);
  grad.addColorStop(0.45, color + '99');
  grad.addColorStop(0.78, color + '28');
  grad.addColorStop(1, color + '00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(canvas, renderer, true);
}

export function createLaptopScreenTexture(renderer, palette) {
  const canvas = makeCanvas(1024, 640);
  const ctx = canvas.getContext('2d');

  // Deep editor canvas
  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle top bar
  ctx.fillStyle = '#ffffff0d';
  ctx.fillRect(0, 0, 1024, 48);
  const barColors = [palette.accent, palette.accent2, '#ffffff44'];
  barColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(32 + i * 24, 24, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#ffffff88';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('sdc-vitb / club-site / main.jsx', 132, 30);

  // Left sidebar rail
  ctx.fillStyle = '#ffffff07';
  ctx.fillRect(0, 48, 220, 592);
  ctx.fillStyle = '#ffffff38';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('EXPLORER', 22, 86);
  const files = ['src/App.jsx', 'src/devices.js', 'src/BootStage.jsx', 'src/themes.js', 'api/join.js', 'package.json'];
  files.forEach((f, i) => {
    if (i === 1) {
      ctx.fillStyle = palette.accent + '28';
      roundRect(ctx, 12, 104 + i * 38, 196, 30, 6);
      ctx.fill();
      ctx.fillStyle = palette.accent;
    } else {
      ctx.fillStyle = '#ffffff88';
    }
    ctx.font = '400 16px "JetBrains Mono", monospace';
    ctx.fillText(f, 24, 125 + i * 38);
  });

  // Code lines
  const lines = [
    [['import ', palette.accent2], ['{ buildStudio } ', '#f5f2f7'], ['from ', palette.accent2], ["'./three/scene'", palette.accent]],
    [['const ', palette.accent2], ['club ', '#f5f2f7'], ['= ', '#ffffff77'], ["'SDC VIT Bhopal'", palette.accent]],
    [['const ', palette.accent2], ['tracks ', '#f5f2f7'], ['= ', '#ffffff77'], ["['Git', 'DSA', 'AI Labs']", '#a5f3fc']],
    [['', '']],
    [['export function ', palette.accent2], ['launchSession', '#ffffff'], ['() {', '#ffffff77']],
    [['  return ', palette.accent2], ['buildStudio', palette.accent], ['({', '#ffffff77']],
    [['    mentors: ', '#f5f2f7'], ['true', palette.accent2], [',', '#ffffff55']],
    [['    departments: ', '#f5f2f7'], ['06', palette.accent], [',', '#ffffff55']],
    [['    shipping: ', '#f5f2f7'], ["'every weekend'", '#86efac'], [',', '#ffffff55']],
    [['  })', '#ffffff77']],
    [['}', '#ffffff77']],
  ];

  ctx.font = '500 22px "JetBrains Mono", monospace';
  lines.forEach((segs, row) => {
    const y = 112 + row * 38;
    ctx.fillStyle = '#ffffff2e';
    ctx.fillText(String(row + 1).padStart(2, '0'), 246, y);
    let x = 294;
    segs.forEach(([text, color]) => {
      if (!text) return;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    });
  });

  // Bottom mini status/preview strip
  const grad = ctx.createLinearGradient(246, 540, 980, 540);
  grad.addColorStop(0, palette.accent + '36');
  grad.addColorStop(1, palette.accent2 + '22');
  ctx.fillStyle = grad;
  roundRect(ctx, 246, 536, 738, 72, 10);
  ctx.fill();
  ctx.strokeStyle = palette.accent + '88';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('</>  Software Development Community', 274, 581);

  return finalizeTexture(canvas, renderer, true);
}

export function createCameraLcdTexture(renderer, palette) {
  const canvas = makeCanvas(512, 340);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 512, 340);

  // Subtle viewfinder frame
  const g = ctx.createLinearGradient(0, 0, 512, 340);
  g.addColorStop(0, palette.accent + '30');
  g.addColorStop(1, palette.accent2 + '22');
  ctx.fillStyle = g;
  ctx.fillRect(24, 52, 464, 232);

  // Rule-of-thirds grid
  ctx.strokeStyle = '#ffffff30';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(178, 52); ctx.lineTo(178, 284);
  ctx.moveTo(334, 52); ctx.lineTo(334, 284);
  ctx.moveTo(24, 129); ctx.lineTo(488, 129);
  ctx.moveTo(24, 206); ctx.lineTo(488, 206);
  ctx.stroke();

  // Focus box
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 198, 126, 116, 84, 6);
  ctx.stroke();

  // Exposure labels
  ctx.fillStyle = '#ffffffd8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('REC  4K 60P', 26, 34);
  ctx.fillText('SDC EVENTS', 368, 34);
  ctx.fillStyle = '#ffffffaa';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('1/125   F1.8   ISO 400   +0.3EV', 26, 316);

  return finalizeTexture(canvas, renderer, true);
}

export function createSynthOledTexture(renderer, palette) {
  const canvas = makeCanvas(640, 260);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 640, 260);

  // Grid
  ctx.strokeStyle = '#ffffff14';
  ctx.lineWidth = 1;
  for (let x = 0; x < 640; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 260); ctx.stroke();
  }
  for (let y = 0; y < 260; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
  }

  // Labels
  ctx.fillStyle = palette.accent;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('WORKSHOP LAB  ·  3 TRACKS', 26, 36);
  ctx.fillStyle = '#ffffff99';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('GIT / DSA / LANGGRAPH', 406, 36);

  // Harmonic waveform
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 24; x <= 616; x += 4) {
    const t = (x - 24) / 592;
    const y = 140 + Math.sin(t * Math.PI * 6) * 46 * Math.sin(t * Math.PI);
    if (x === 24) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Secondary waveform
  ctx.strokeStyle = palette.accent2;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 24; x <= 616; x += 4) {
    const t = (x - 24) / 592;
    const y = 140 + Math.cos(t * Math.PI * 9) * 28 * Math.sin(t * Math.PI);
    if (x === 24) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Step bars
  for (let i = 0; i < 16; i++) {
    const h = 10 + ((i * 19) % 28);
    ctx.fillStyle = i % 4 === 0 ? palette.accent : '#ffffff33';
    roundRect(ctx, 26 + i * 37, 232 - h, 24, h, 4);
    ctx.fill();
  }

  return finalizeTexture(canvas, renderer, true);
}

export function createVentGrilleTexture(renderer) {
  const canvas = makeCanvas(256, 128);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#07080a';
  for (let y = 14; y < 120; y += 16) {
    for (let x = 12; x < 248; x += 18) {
      roundRect(ctx, x, y, 10, 9, 2);
      ctx.fill();
    }
  }
  return finalizeTexture(canvas, renderer, true);
}

export function createMonitorOrgTexture(renderer, palette) {
  const canvas = makeCanvas(1024, 420);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 1024, 420);

  // Subtle top bar
  ctx.fillStyle = '#ffffff0a';
  ctx.fillRect(0, 0, 1024, 46);
  ctx.fillStyle = palette.accent;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('SDC VIT BHOPAL  ·  CORE PANEL & STRUCTURE', 32, 30);

  // Org nodes
  const drawNode = (x, y, w, h, title, sub, highlight = false) => {
    ctx.fillStyle = highlight ? palette.accent + '26' : '#ffffff0c';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = highlight ? palette.accent : '#ffffff2b';
    ctx.lineWidth = highlight ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, x + 20, y + 38);
    ctx.fillStyle = highlight ? palette.accent : '#ffffff88';
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillText(sub, x + 20, y + 66);
  };

  // Connecting lines
  ctx.strokeStyle = palette.accent2 + '88';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(512, 168); ctx.lineTo(512, 208);
  ctx.moveTo(192, 208); ctx.lineTo(832, 208);
  [192, 512, 832].forEach((cx) => {
    ctx.moveTo(cx, 208); ctx.lineTo(cx, 240);
  });
  ctx.stroke();

  drawNode(362, 82, 300, 86, 'Kalpesh Parashar', 'PRESIDENT · SDC', true);
  drawNode(54, 240, 276, 86, 'Ananya R. Pandey', 'VICE-PRESIDENT');
  drawNode(374, 240, 276, 86, 'Daksh Rathore', 'GENERAL SECRETARY');
  drawNode(694, 240, 276, 86, 'Sejal Mishra', 'OPERATIONS LEAD');

  ctx.fillStyle = '#ffffff55';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('06 DEPARTMENTS  ·  03 WORKSHOP TRACKS  ·  ACTIVE ROSTER', 262, 382);

  return finalizeTexture(canvas, renderer, true);
}

export function createPhoneScreenTexture(renderer, palette) {
  const canvas = makeCanvas(512, 1024);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle top glow
  const g = ctx.createRadialGradient(256, 120, 20, 256, 120, 420);
  g.addColorStop(0, palette.accent + '3a');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 560);

  // Status bar
  ctx.fillStyle = '#ffffffd0';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('09:41', 40, 58);
  ctx.fillText('5G', 430, 58);

  // Dynamic island cutout hint
  ctx.fillStyle = '#000000';
  roundRect(ctx, 184, 34, 144, 34, 17);
  ctx.fill();

  // Header
  ctx.fillStyle = palette.accent;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('</> JOIN SDC', 40, 152);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Show us', 40, 224);
  ctx.fillText('your build.', 40, 280);

  // Form field preview cards
  const fields = [
    ['GITHUB REPO', 'github.com/you/project'],
    ['REGISTRATION', '23BCE10001'],
    ['PITCH', 'What broke & how you fixed it'],
  ];
  fields.forEach(([label, val], i) => {
    const y = 344 + i * 144;
    ctx.fillStyle = '#ffffff0d';
    roundRect(ctx, 36, y, 440, 112, 20);
    ctx.fill();
    ctx.strokeStyle = i === 0 ? palette.accent : '#ffffff22';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff77';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(label, 62, y + 40);
    ctx.fillStyle = '#ffffffe8';
    ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(val, 62, y + 80);
  });

  // Submit button
  const btnG = ctx.createLinearGradient(36, 816, 476, 816);
  btnG.addColorStop(0, palette.accent);
  btnG.addColorStop(1, palette.accent2);
  ctx.fillStyle = btnG;
  roundRect(ctx, 36, 812, 440, 82, 20);
  ctx.fill();
  ctx.fillStyle = '#0a080c';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Submit Application  →', 112, 862);

  // Home indicator
  ctx.fillStyle = '#ffffff44';
  roundRect(ctx, 176, 976, 160, 8, 4);
  ctx.fill();

  return finalizeTexture(canvas, renderer, true);
}

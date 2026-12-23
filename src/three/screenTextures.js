import * as THREE from 'three';
import { normalizeColeads } from '../data/content.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function createCanvasTexture(canvas, renderer, isColor = true) {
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

function truncateText(ctx, text, maxW) {
  const s = String(text || '');
  if (ctx.measureText(s).width <= maxW) return s;
  let out = s;
  while (out.length > 0 && ctx.measureText(out + '…').width > maxW) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

function wrapText(ctx, text, maxW, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = cur + ' ' + words[i];
    if (ctx.measureText(next).width <= maxW) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines) lines.push(truncateText(ctx, cur, maxW));
  return lines;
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
  return createCanvasTexture(canvas, renderer, true);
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
  return createCanvasTexture(canvas, renderer, true);
}

/* --------------------------------------------------------------------------
   HOME — Interactive Laptop IDE Canvas
   -------------------------------------------------------------------------- */
const JS_KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'for',
  'if',
  'else',
  'while',
  'new',
  'import',
  'export',
  'from',
  'true',
  'false',
  'null',
  'undefined',
  'of',
  'in',
  'async',
  'await',
]);

function drawCodeLine(ctx, line, startX, y, maxW, palette) {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//')) {
    ctx.fillStyle = '#ffffff58';
    ctx.fillText(truncateText(ctx, line, maxW), startX, y);
    return;
  }

  // Lightweight JS tokenizer for clean crisp syntax coloring on canvas
  const tokenRe = /("(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b|[^\s])/g;
  let x = startX;
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const ws = line.slice(lastIndex, match.index);
      x += ctx.measureText(ws).width;
    }
    const tok = match[0];
    if (x > startX + maxW - 18) {
      ctx.fillStyle = '#ffffff66';
      ctx.fillText('…', x, y);
      break;
    }
    if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      ctx.fillStyle = '#86efac';
    } else if (/^\d/.test(tok)) {
      ctx.fillStyle = palette.accent2;
    } else if (JS_KEYWORDS.has(tok)) {
      ctx.fillStyle = palette.accent;
    } else if (tok === 'console' || tok === 'log' || tok === 'forEach' || tok === 'sort' || tok === 'join') {
      ctx.fillStyle = '#a5f3fc';
    } else if (/^[A-Za-z_$]/.test(tok)) {
      ctx.fillStyle = '#f5f2f7';
    } else {
      ctx.fillStyle = '#ffffff80';
    }
    ctx.fillText(tok, x, y);
    x += ctx.measureText(tok).width;
    lastIndex = tokenRe.lastIndex;
  }
}

export function createLaptopScreenBundle(renderer, palette, initialState) {
  const canvas = makeCanvas(1024, 640);
  drawLaptopScreen(canvas, palette, initialState);
  const texture = createCanvasTexture(canvas, renderer, true);
  return { canvas, texture };
}

export function drawLaptopScreen(canvas, palette, state = {}) {
  const ctx = canvas.getContext('2d');
  const code = state.code || '';
  const output = Array.isArray(state.output) ? state.output : [];
  const isError = Boolean(state.error);
  const runCount = state.runCount || 0;

  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle top title bar
  ctx.fillStyle = '#ffffff0e';
  ctx.fillRect(0, 0, 1024, 48);
  [palette.accent, palette.accent2, '#ffffff44'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(30 + i * 22, 24, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#ffffffaa';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('sdc-vitb / sandbox.js  ·  LIVE', 122, 30);

  ctx.fillStyle = palette.accent;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  const badge = `RUN #${String(runCount).padStart(2, '0')}`;
  ctx.fillText(badge, 912, 30);

  // Left explorer rail
  ctx.fillStyle = '#ffffff08';
  ctx.fillRect(0, 48, 210, 592);
  ctx.strokeStyle = '#ffffff14';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(210, 48);
  ctx.lineTo(210, 640);
  ctx.stroke();

  ctx.fillStyle = '#ffffff45';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('WORKSPACE', 20, 84);
  const files = ['sandbox.js', 'algo-lab.js', 'camera.jsx', 'server.js', 'org-tree.js', 'join.api.js'];
  files.forEach((f, i) => {
    if (i === 0) {
      ctx.fillStyle = palette.accent + '2b';
      roundRect(ctx, 10, 102 + i * 38, 190, 30, 6);
      ctx.fill();
      ctx.fillStyle = palette.accent;
    } else {
      ctx.fillStyle = '#ffffff75';
    }
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(f, 22, 122 + i * 38);
  });

  // Code area
  const codeLines = code.split('\n').slice(0, 10);
  ctx.font = '500 19px "JetBrains Mono", monospace';
  codeLines.forEach((line, row) => {
    const y = 94 + row * 34;
    if (row === codeLines.length - 1) {
      ctx.fillStyle = '#ffffff08';
      ctx.fillRect(211, y - 22, 812, 30);
    }
    ctx.fillStyle = '#ffffff36';
    ctx.fillText(String(row + 1).padStart(2, '0'), 230, y);
    drawCodeLine(ctx, line, 274, y, 720, palette);
  });

  // Live caret marker at end of code viewport
  const caretRow = Math.max(0, codeLines.length - 1);
  const lastLine = codeLines[caretRow] || '';
  const caretX = Math.min(986, 274 + ctx.measureText(lastLine).width + 4);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(caretX, 94 + caretRow * 34 - 18, 8, 22);

  // Console output drawer
  ctx.fillStyle = isError ? '#451226' : '#08060f';
  roundRect(ctx, 230, 444, 768, 172, 12);
  ctx.fill();
  ctx.strokeStyle = isError ? '#f472b6bb' : palette.accent + '70';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isError ? '#f472b6' : palette.accent;
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(isError ? 'CONSOLE · ERROR' : 'CONSOLE · OUTPUT', 252, 474);

  const displayLines = output.length ? output.slice(0, 4) : ['Click Run to execute code on the 3D screen.'];
  ctx.font = '500 18px "JetBrains Mono", monospace';
  displayLines.forEach((line, i) => {
    ctx.fillStyle = isError ? '#fecdd3' : '#f5f2f7';
    ctx.fillText(truncateText(ctx, `> ${line}`, 724), 252, 508 + i * 28);
  });
}

/* --------------------------------------------------------------------------
   EVENTS — Camera Articulating LCD (renders real event photos!)
   -------------------------------------------------------------------------- */
export function createCameraLcdBundle(renderer, palette, initialState) {
  const canvas = makeCanvas(512, 340);
  drawCameraLcd(canvas, palette, initialState);
  const texture = createCanvasTexture(canvas, renderer, true);
  return { canvas, texture };
}

export function drawCameraLcd(canvas, palette, state = {}) {
  const ctx = canvas.getContext('2d');
  const { imageEl = null, title = 'SDC Events', index = 0, total = 5 } = state;

  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 512, 340);

  // Viewport frame
  const vx = 18;
  const vy = 44;
  const vw = 476;
  const vh = 248;

  ctx.save();
  roundRect(ctx, vx, vy, vw, vh, 8);
  ctx.clip();

  if (imageEl && imageEl.complete && imageEl.naturalWidth > 0) {
    // Cover crop so photo fills viewfinder with no distortion
    const imgRatio = imageEl.naturalWidth / imageEl.naturalHeight;
    const boxRatio = vw / vh;
    let sx = 0;
    let sy = 0;
    let sw = imageEl.naturalWidth;
    let sh = imageEl.naturalHeight;
    if (imgRatio > boxRatio) {
      sw = sh * boxRatio;
      sx = (imageEl.naturalWidth - sw) / 2;
    } else {
      sh = sw / boxRatio;
      sy = (imageEl.naturalHeight - sh) / 2;
    }
    ctx.drawImage(imageEl, sx, sy, sw, sh, vx, vy, vw, vh);
    // Subtle dark vignette at edges for HUD legibility
    const vig = ctx.createLinearGradient(0, vy, 0, vy + vh);
    vig.addColorStop(0, 'rgba(8,6,14,0.35)');
    vig.addColorStop(0.5, 'rgba(8,6,14,0.02)');
    vig.addColorStop(1, 'rgba(8,6,14,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(vx, vy, vw, vh);
  } else {
    const g = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
    g.addColorStop(0, palette.accent + '38');
    g.addColorStop(1, palette.accent2 + '28');
    ctx.fillStyle = g;
    ctx.fillRect(vx, vy, vw, vh);
  }

  // Rule-of-thirds overlay
  ctx.strokeStyle = '#ffffff38';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(vx + vw / 3, vy);
  ctx.lineTo(vx + vw / 3, vy + vh);
  ctx.moveTo(vx + (vw * 2) / 3, vy);
  ctx.lineTo(vx + (vw * 2) / 3, vy + vh);
  ctx.moveTo(vx, vy + vh / 3);
  ctx.lineTo(vx + vw, vy + vh / 3);
  ctx.moveTo(vx, vy + (vh * 2) / 3);
  ctx.lineTo(vx + vw, vy + (vh * 2) / 3);
  ctx.stroke();

  // Focus brackets
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.5;
  const fx = 196;
  const fy = 122;
  const fw = 120;
  const fh = 88;
  const b = 18;
  ctx.beginPath();
  ctx.moveTo(fx, fy + b); ctx.lineTo(fx, fy); ctx.lineTo(fx + b, fy);
  ctx.moveTo(fx + fw - b, fy); ctx.lineTo(fx + fw, fy); ctx.lineTo(fx + fw, fy + b);
  ctx.moveTo(fx, fy + fh - b); ctx.lineTo(fx, fy + fh); ctx.lineTo(fx + b, fy + fh);
  ctx.moveTo(fx + fw - b, fy + fh); ctx.lineTo(fx + fw, fy + fh); ctx.lineTo(fx + fw, fy + fh - b);
  ctx.stroke();

  ctx.restore();

  // Top telemetry bar
  ctx.fillStyle = palette.accent2;
  ctx.beginPath();
  ctx.arc(28, 24, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffffe0';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('LIVE VIEW', 42, 29);
  ctx.fillStyle = '#ffffffb0';
  ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, 426, 29);

  // Bottom bar with event title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(truncateText(ctx, title, 340), 20, 322);
  ctx.fillStyle = palette.accent;
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('F1.8 · 1/125', 384, 322);
}

/* --------------------------------------------------------------------------
   WORKSHOPS — Algorithm Visualizer OLED
   -------------------------------------------------------------------------- */
export function createAlgoOledBundle(renderer, palette, initialState) {
  const canvas = makeCanvas(640, 220);
  drawAlgoOled(canvas, palette, initialState);
  const texture = createCanvasTexture(canvas, renderer, true);
  return { canvas, texture };
}

export function drawAlgoOled(canvas, palette, state = {}) {
  const ctx = canvas.getContext('2d');
  const algoLabel = String(state.algoType || 'bubble').toUpperCase() + ' SORT';
  const comparisons = state.comparisons ?? 0;
  const swaps = state.swaps ?? 0;
  const sorted = Boolean(state.sorted);
  const stepLabel = state.stepLabel || 'Running…';

  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 640, 220);

  // Subtle grid
  ctx.strokeStyle = '#ffffff10';
  ctx.lineWidth = 1;
  for (let x = 0; x < 640; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 220); ctx.stroke();
  }
  for (let y = 0; y < 220; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
  }

  // Top header
  ctx.fillStyle = sorted ? '#86efac' : palette.accent;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(algoLabel, 28, 44);

  ctx.fillStyle = sorted ? '#86efac' : palette.accent2;
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(sorted ? 'SORTED ✓' : 'ACTIVE', 510, 44);

  // Metric cards
  const metrics = [
    ['COMPARISONS', String(comparisons).padStart(3, '0'), 28],
    ['SWAPS / WRITES', String(swaps).padStart(3, '0'), 242],
    ['COMPLEXITY', 'O(n²)', 456],
  ];
  metrics.forEach(([label, val, x]) => {
    ctx.fillStyle = '#ffffff0c';
    roundRect(ctx, x, 68, 156, 86, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffffff20';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff80';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(label, x + 14, 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(val, x + 14, 134);
  });

  // Status ticker
  ctx.fillStyle = '#ffffffb8';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, `STEP · ${stepLabel}`, 584), 28, 192);
}

/* --------------------------------------------------------------------------
   PANEL — Curved Ultrawide Monitor Full Deep Org Tree
   -------------------------------------------------------------------------- */
export function createMonitorOrgBundle(renderer, palette, initialState) {
  const canvas = makeCanvas(1024, 420);
  drawMonitorOrgTexture(canvas, palette, initialState);
  const texture = createCanvasTexture(canvas, renderer, true);
  return { canvas, texture };
}

export function drawMonitorOrgTexture(canvas, palette, state = {}) {
  const ctx = canvas.getContext('2d');
  const { panel = [], departments = [], view = 'full', scroll = 0 } = state;

  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 1024, 420);

  const drawNode = (x, y, w, h, title, sub, highlight = false, compact = false) => {
    ctx.fillStyle = highlight ? palette.accent + '2a' : '#ffffff0f';
    roundRect(ctx, x, y, w, h, compact ? 10 : 12);
    ctx.fill();
    ctx.strokeStyle = highlight ? palette.accent : '#ffffff2c';
    ctx.lineWidth = highlight ? 2 : 1.3;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = compact ? '700 14px "Plus Jakarta Sans", sans-serif' : '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(truncateText(ctx, title, w - 20), x + 12, y + (compact ? 22 : 30));

    ctx.fillStyle = highlight ? palette.accent : '#ffffff88';
    ctx.font = compact ? '500 10px "JetBrains Mono", monospace' : '500 12px "JetBrains Mono", monospace';
    ctx.fillText(truncateText(ctx, sub, w - 20), x + 12, y + (compact ? 38 : 52));
  };

  // Clip scrollable content area below top header
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 48, 1024, 372);
  ctx.clip();

  const president = panel[0] || { name: 'Kalpesh Parashar', title: 'President' };
  const execs = panel.slice(1, 4);

  if (view === 'core') {
    ctx.strokeStyle = palette.accent2 + '88';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(512, 162); ctx.lineTo(512, 206);
    ctx.moveTo(192, 206); ctx.lineTo(832, 206);
    [192, 512, 832].forEach((cx) => {
      ctx.moveTo(cx, 206); ctx.lineTo(cx, 238);
    });
    ctx.stroke();

    drawNode(362, 84, 300, 78, president.name, 'PRESIDENT · SDC', true);
    execs.forEach((m, i) => {
      const role = i === 0 ? 'VICE-PRESIDENT' : i === 1 ? 'GENERAL SECRETARY' : 'OPERATIONS LEAD';
      drawNode(54 + i * 320, 238, 276, 78, m.name, role, false);
    });
    ctx.fillStyle = '#ffffff60';
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillText('EXECUTIVE CORE · 04 MEMBERS', 386, 366);
  } else if (view === 'depts') {
    const colW = 152;
    const gap = 14;
    const startX = 24;
    departments.slice(0, 6).forEach((d, i) => {
      const x = startX + i * (colW + gap);
      const co = normalizeColeads(d);
      drawNode(x, 76, colW, 50, d.name, 'DEPARTMENT', true, true);
      ctx.strokeStyle = palette.accent2 + '70';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + colW / 2, 126);
      ctx.lineTo(x + colW / 2, 152);
      ctx.stroke();
      drawNode(x, 152, colW, 50, d.lead, 'LEAD', false, true);

      let curY = 202;
      co.forEach((c) => {
        ctx.strokeStyle = '#ffffff40';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + colW / 2, curY);
        ctx.lineTo(x + colW / 2, curY + 20);
        ctx.stroke();
        curY += 20;
        drawNode(x, curY, colW, 48, c.name, 'CO-LEAD', false, true);
        curY += 48;
      });
    });
    ctx.fillStyle = '#ffffff5c';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText('6 DEPARTMENTS · LEADS & CO-LEADS WITH LINKEDIN PROFILES', 270, 392);
  } else {
    // Full vertical org tree panning smoothly with `scroll` (0..1)
    const totalHeight = 560;
    const offsetY = -scroll * Math.max(0, totalHeight - 360);
    ctx.translate(0, offsetY);

    // President
    drawNode(362, 66, 300, 68, president.name, 'PRESIDENT · SDC', true);
    ctx.strokeStyle = palette.accent2 + '88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(512, 134); ctx.lineTo(512, 160);
    ctx.moveTo(192, 160); ctx.lineTo(832, 160);
    [192, 512, 832].forEach((cx) => {
      ctx.moveTo(cx, 160); ctx.lineTo(cx, 178);
    });
    ctx.stroke();

    // Execs
    execs.forEach((m, i) => {
      const role = i === 0 ? 'VICE-PRESIDENT' : i === 1 ? 'GENERAL SECRETARY' : 'OPERATIONS LEAD';
      drawNode(54 + i * 320, 178, 276, 66, m.name, role, false);
    });

    // Connector trunk to 6 departments
    const colW = 152;
    const gap = 14;
    const startX = 24;
    const centers = departments.slice(0, 6).map((_, i) => startX + i * (colW + gap) + colW / 2);
    ctx.strokeStyle = palette.accent + '88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(512, 244);
    ctx.lineTo(512, 274);
    ctx.moveTo(centers[0], 274);
    ctx.lineTo(centers[centers.length - 1], 274);
    centers.forEach((cx) => {
      ctx.moveTo(cx, 274);
      ctx.lineTo(cx, 294);
    });
    ctx.stroke();

    // Dept Lead + Co-leads columns
    departments.slice(0, 6).forEach((d, i) => {
      const x = startX + i * (colW + gap);
      const co = normalizeColeads(d);
      drawNode(x, 294, colW, 50, d.name, 'DEPT', true, true);

      ctx.strokeStyle = '#ffffff45';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + colW / 2, 344);
      ctx.lineTo(x + colW / 2, 364);
      ctx.stroke();
      drawNode(x, 364, colW, 48, d.lead, 'LEAD', false, true);

      let cy = 412;
      co.forEach((c) => {
        ctx.strokeStyle = '#ffffff38';
        ctx.beginPath();
        ctx.moveTo(x + colW / 2, cy);
        ctx.lineTo(x + colW / 2, cy + 16);
        ctx.stroke();
        cy += 16;
        drawNode(x, cy, colW, 46, c.name, 'CO-LEAD', false, true);
        cy += 46;
      });
    });
  }

  ctx.restore();

  // Persistent header bar
  ctx.fillStyle = palette.screenBg + 'ee';
  ctx.fillRect(0, 0, 1024, 48);
  ctx.strokeStyle = '#ffffff18';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(1024, 48);
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(`SDC VITB  ·  ORG TREE [${view.toUpperCase()}]`, 26, 30);

  if (view === 'full') {
    // Scroll track indicator on right edge
    ctx.fillStyle = '#ffffff1a';
    roundRect(ctx, 1004, 62, 6, 342, 3);
    ctx.fill();
    ctx.fillStyle = palette.accent;
    roundRect(ctx, 1004, 62 + scroll * 242, 6, 100, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff78';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText('DRAG SLIDER TO PAN', 836, 30);
  }
}

/* --------------------------------------------------------------------------
   JOIN — Handheld Phone Live Form Mirror
   -------------------------------------------------------------------------- */
export function createPhoneScreenBundle(renderer, palette, initialState) {
  const canvas = makeCanvas(512, 1024);
  drawPhoneScreen(canvas, palette, initialState);
  const texture = createCanvasTexture(canvas, renderer, true);
  return { canvas, texture };
}

export function drawPhoneScreen(canvas, palette, state = {}) {
  const ctx = canvas.getContext('2d');
  const { name = '', regNumber = '', repoUrl = '', project = '' } = state;

  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 512, 1024);

  const g = ctx.createRadialGradient(256, 120, 20, 256, 120, 420);
  g.addColorStop(0, palette.accent + '3c');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 560);

  // Status bar
  ctx.fillStyle = '#ffffffd0';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('09:41', 40, 58);
  ctx.fillText('5G', 430, 58);

  // Dynamic island
  ctx.fillStyle = '#000000';
  roundRect(ctx, 184, 34, 144, 34, 17);
  ctx.fill();

  // Header
  ctx.fillStyle = palette.accent;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('</> JOIN SDC · LIVE', 40, 142);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(name.trim() ? truncateText(ctx, `Hi, ${name.trim().split(' ')[0]}.`, 432) : 'Show us', 40, 208);
  ctx.fillText(name.trim() ? 'Ready to ship?' : 'your build.', 40, 260);

  // Live synced fields
  const fields = [
    ['APPLICANT', name.trim() || 'Ada Lovelace', !!name.trim()],
    ['REGISTRATION', regNumber.trim().toUpperCase() || '23BCE10001', !!regNumber.trim()],
    ['GITHUB REPO', repoUrl.trim().replace(/^https?:\/\//i, '') || 'github.com/you/project', !!repoUrl.trim()],
    ['PROJECT PITCH', project.trim() || 'What broke & how you fixed it', !!project.trim()],
  ];

  fields.forEach(([label, val, filled], i) => {
    const isPitch = i === 3;
    const h = isPitch ? 132 : 96;
    const y = 310 + i * 116;
    ctx.fillStyle = filled ? palette.accent + '18' : '#ffffff0c';
    roundRect(ctx, 36, y, 440, h, 18);
    ctx.fill();
    ctx.strokeStyle = filled ? palette.accent : '#ffffff22';
    ctx.lineWidth = filled ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = filled ? palette.accent : '#ffffff70';
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(label, 58, y + 32);

    ctx.fillStyle = filled ? '#ffffff' : '#ffffff68';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    if (isPitch) {
      const wrapped = wrapText(ctx, val, 396, 2);
      wrapped.forEach((ln, li) => ctx.fillText(ln, 58, y + 66 + li * 28));
    } else {
      ctx.fillText(truncateText(ctx, val, 396), 58, y + 68);
    }
  });

  // Progress bar button
  const filledCount = [name, regNumber, repoUrl, project].filter((v) => v.trim().length > 0).length;
  const pct = filledCount / 4;
  ctx.fillStyle = '#ffffff18';
  roundRect(ctx, 36, 822, 440, 82, 20);
  ctx.fill();
  if (pct > 0) {
    const btnG = ctx.createLinearGradient(36, 822, 476, 822);
    btnG.addColorStop(0, palette.accent);
    btnG.addColorStop(1, palette.accent2);
    ctx.fillStyle = btnG;
    roundRect(ctx, 36, 822, Math.max(96, 440 * pct), 82, 20);
    ctx.fill();
  }
  ctx.fillStyle = pct >= 0.5 ? '#0a0810' : '#ffffffd0';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(filledCount === 4 ? 'Ready to Submit →' : `Application ${Math.round(pct * 100)}% Ready`, 112, 872);

  // Home indicator
  ctx.fillStyle = '#ffffff44';
  roundRect(ctx, 176, 976, 160, 8, 4);
  ctx.fill();
}

/* --------------------------------------------------------------------------
   DEPARTMENTS — Holographic Department Pod Display Face
   -------------------------------------------------------------------------- */
export function createDeptPodBundle(renderer, palette, deptState) {
  const canvas = makeCanvas(512, 320);
  drawDeptPodScreen(canvas, palette, deptState);
  const texture = createCanvasTexture(canvas, renderer, true);
  return { canvas, texture };
}

export function drawDeptPodScreen(canvas, palette, state = {}) {
  const ctx = canvas.getContext('2d');
  const { index = 0, name = 'Department', lead = 'Lead', coleads = [], active = false } = state;

  ctx.fillStyle = palette.screenBg;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle diagonal glow wash
  const g = ctx.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, active ? palette.accent + '42' : palette.accent + '18');
  g.addColorStop(1, active ? palette.accent2 + '28' : 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Border frame
  ctx.strokeStyle = active ? palette.accent : '#ffffff2c';
  ctx.lineWidth = active ? 6 : 2;
  roundRect(ctx, 10, 10, 492, 300, 16);
  ctx.stroke();

  // Top index + status
  ctx.fillStyle = active ? palette.accent : '#ffffff88';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`DEPT ${String(index + 1).padStart(2, '0')}`, 32, 54);
  ctx.fillStyle = active ? palette.accent2 : '#ffffff55';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(active ? 'ACTIVE NODE' : 'STANDBY', active ? 364 : 396, 52);

  // Department title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(truncateText(ctx, name, 444), 32, 128);

  // Divider
  ctx.strokeStyle = '#ffffff1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 152);
  ctx.lineTo(480, 152);
  ctx.stroke();

  // Lead row
  ctx.fillStyle = palette.accent;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('LEAD', 32, 190);
  ctx.fillStyle = '#f5f2f7';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(truncateText(ctx, lead, 444), 32, 224);

  // Co-leads row
  const coNames = coleads.map((c) => (typeof c === 'string' ? c : c.name)).filter(Boolean);
  ctx.fillStyle = '#ffffff70';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText(coNames.length ? `CO-LEADS (${coNames.length})` : 'CORE TEAM', 32, 264);
  ctx.fillStyle = '#d4d0e0';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    truncateText(ctx, coNames.length ? coNames.join(' · ') : 'Led directly by department lead', 444),
    32,
    292
  );
}

// Canvas rendering for The Night Archivist: painted room, living overlays,
// brass-and-teal HUD, inventory tray, and the four lock panels.
import { TITLE, SUBTITLE, BOOKS, ITEMS, HOTSPOTS, LOCKS, DEPTH_LINE } from './data.js';

export const W = 1280;
export const H = 720;

const INK = '#f3e5c3';
const DIM = '#c9b48a';
const BRASS = '#e8b34b';
const TEAL = '#2a7f7a';
const PANEL = 'rgba(16,32,36,0.94)';
const PANEL_EDGE = 'rgba(232,179,75,0.85)';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function chip(ctx, s, x, y, size, fg, bg) {
  ctx.font = `700 ${size}px Georgia, serif`;
  const w = ctx.measureText(s).width + 18;
  rr(ctx, x - w / 2, y - size * 0.85, w, size * 1.7, size * 0.8);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, s, x, y + 1, size, fg, 'center');
  return w;
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawRoom(ctx, state, t) {
  if (state.roomImg && state.roomImg.complete) {
    ctx.drawImage(state.roomImg, 0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#274b52');
    g.addColorStop(1, '#14282c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // Warm lamp breathing + vignette.
  const flicker = 0.05 + 0.015 * Math.sin(t * 2.1) + 0.01 * Math.sin(t * 7.3);
  for (const [lx, ly] of [[558, 108], [812, 92]]) {
    const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 240);
    g.addColorStop(0, `rgba(255,196,92,${0.20 + flicker})`);
    g.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 240, ly - 240, 480, 480);
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(4,10,12,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // Drifting dust in the lamplight.
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 42; i++) {
    const px = (i * 173 + t * (6 + (i % 5) * 2)) % W;
    const py = 90 + ((i * 97 + Math.sin(t * 0.6 + i) * 14) % 480);
    ctx.globalAlpha = 0.10 + 0.12 * ((i * 7) % 10) / 10;
    ctx.beginPath();
    ctx.arc(px, py, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.escaped) drawOpenDoorGlow(ctx, t);
}

function drawOpenDoorGlow(ctx, t) {
  const g = ctx.createRadialGradient(1052, 350, 20, 1052, 350, 330);
  g.addColorStop(0, `rgba(255,224,150,${0.55 + 0.08 * Math.sin(t * 3)})`);
  g.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(700, 0, 580, 700);
  ctx.save();
  ctx.translate(1052, 350);
  ctx.rotate(Math.sin(t * 0.8) * 0.02);
  rr(ctx, -76, -190, 152, 380, 76);
  ctx.fillStyle = 'rgba(255,238,190,0.88)';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 6;
  ctx.stroke();
  text(ctx, '☀', 0, -40, 64, '#b97e1e', 'center');
  text(ctx, 'DAWN', 0, 30, 30, '#7a5210', 'center');
  ctx.restore();
}

function lockDone(state, id) {
  if (id === 'dial') return state.dialSolved;
  if (id === 'keypad') return state.safeOpen;
  return state.escaped;
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,26,0.88)';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, 58, W, 2);
  text(ctx, TITLE, 22, 24, 25, INK, 'left', '800');
  text(ctx, SUBTITLE, 22, 47, 12.5, DIM, 'left', '400');
  // Lock tracker, centre.
  let x = 468;
  for (const lock of LOCKS) {
    const done = lockDone(state, lock.id);
    const active = !done && LOCKS.find((l) => !lockDone(state, l.id))?.id === lock.id;
    const label = `${done ? '✓' : active ? '◆' : '🔒'} ${lock.name}`;
    ctx.font = '700 13px Georgia, serif';
    const w = ctx.measureText(label).width + 22;
    rr(ctx, x, 12, w, 34, 17);
    ctx.fillStyle = done ? 'rgba(42,127,122,0.9)' : active ? 'rgba(150,102,24,0.95)' : 'rgba(38,52,56,0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? BRASS : 'rgba(232,179,75,0.4)';
    ctx.lineWidth = active ? 2 : 1;
    ctx.stroke();
    text(ctx, label, x + w / 2, 30, 13, done || active ? '#fff6dd' : DIM, 'center');
    x += w + 10;
  }
  text(ctx, `⏱ ${fmtTime(state.elapsed)}`, 1150, 24, 20, INK, 'center', '800');
  text(ctx, `moves ${state.moves} · hints ${state.hintsUsed}`, 1150, 47, 12, DIM, 'center', '400');
}

function drawObjective(ctx, state) {
  const next = LOCKS.find((l) => !lockDone(state, l.id));
  const msg = state.escaped
    ? 'You are out. The archive keeps its secrets — most of them.'
    : next ? `NEXT: ${next.hint}` : '';
  ctx.font = '600 14.5px Georgia, serif';
  const w = Math.min(760, ctx.measureText(msg).width + 30);
  rr(ctx, 18, 70, w, 34, 10);
  ctx.fillStyle = 'rgba(12,26,30,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.5)';
  ctx.stroke();
  text(ctx, msg, 33, 88, 14.5, INK, 'left', '600');
  chip(ctx, DEPTH_LINE, 1098, 88, 12.5, INK, 'rgba(12,26,30,0.82)');
}

function drawHotspots(ctx, state, t) {
  if (state.panel || state.escaped) return;
  for (const hs of HOTSPOTS) {
    const main = hs.key !== '';
    const pulse = 1 + 0.06 * Math.sin(t * 3 + hs.x * 0.01);
    const hovered = state.hover === hs.id;
    ctx.beginPath();
    ctx.arc(hs.x, hs.y, (main ? 17 : 11) * pulse, 0, Math.PI * 2);
    ctx.fillStyle = hovered ? 'rgba(255,210,110,0.95)' : main ? 'rgba(232,179,75,0.88)' : 'rgba(240,220,170,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,38,8,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, main ? hs.key : '·', hs.x, hs.y + 1, main ? 15 : 14, '#2c1c05', 'center', '800');
    if (main || hovered) {
      chip(ctx, hs.label, hs.x, hs.y - (main ? 38 : 30), 12, INK, 'rgba(12,26,30,0.85)');
    }
  }
}

function drawInventory(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,26,0.90)';
  ctx.fillRect(0, H - 66, W, 66);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, H - 68, W, 2);
  text(ctx, 'INVENTORY', 22, H - 44, 13, BRASS, 'left', '800');
  text(ctx, 'what you have found', 22, H - 22, 11.5, DIM, 'left', '400');
  const slots = ['magnifier', 'brassKey', 'vaultCard', 'stamp1', 'stamp2', 'stamp3'];
  let x = 150;
  for (const id of slots) {
    const has = state.inventory.includes(id);
    rr(ctx, x, H - 58, 118, 48, 10);
    ctx.fillStyle = has ? 'rgba(64,48,20,0.95)' : 'rgba(30,42,46,0.8)';
    ctx.fill();
    ctx.strokeStyle = has ? BRASS : 'rgba(201,180,138,0.35)';
    ctx.lineWidth = has ? 2 : 1;
    ctx.stroke();
    if (has) {
      text(ctx, ITEMS[id].icon, x + 24, H - 34, 24, BRASS, 'center');
      text(ctx, ITEMS[id].name, x + 72, H - 34, 13.5, INK, 'center');
    } else {
      text(ctx, '— empty —', x + 59, H - 34, 12, 'rgba(201,180,138,0.6)', 'center', '400');
    }
    x += 128;
  }
  const stamps = state.inventory.filter((i) => i.startsWith('stamp')).length;
  chip(ctx, `☾ stamps ${stamps}/3`, 1015, H - 34, 13, INK, 'rgba(30,42,46,0.9)');
  rr(ctx, 1096, H - 58, 76, 48, 10);
  ctx.fillStyle = 'rgba(42,127,122,0.9)';
  ctx.fill();
  text(ctx, 'HINT', 1134, H - 40, 15, '#ffffff', 'center', '800');
  text(ctx, 'key H', 1134, H - 20, 11, '#d8f2ee', 'center', '400');
  rr(ctx, 1182, H - 58, 80, 48, 10);
  ctx.fillStyle = 'rgba(90,52,40,0.9)';
  ctx.fill();
  text(ctx, 'RESET', 1222, H - 40, 15, '#ffffff', 'center', '800');
  text(ctx, 'key R', 1222, H - 20, 11, '#f2ddd2', 'center', '400');
}

function drawMessage(ctx, state) {
  if (!state.message) return;
  ctx.font = '600 16px Georgia, serif';
  const w = Math.min(980, ctx.measureText(state.message).width + 44);
  rr(ctx, (W - w) / 2, H - 116, w, 40, 12);
  ctx.fillStyle = 'rgba(14,28,32,0.94)';
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, state.message, W / 2, H - 95, 16, INK, 'center', '600');
}

function panelShell(ctx, title, sub) {
  ctx.fillStyle = 'rgba(5,12,14,0.55)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, 290, 104, 700, 500, 22);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, 306, 120, 668, 468, 16);
  ctx.strokeStyle = 'rgba(232,179,75,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, title, W / 2, 152, 30, INK, 'center', '800');
  text(ctx, sub, W / 2, 184, 15, DIM, 'center', '400');
  // Close button.
  ctx.beginPath();
  ctx.arc(948, 146, 20, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(120,52,40,0.95)';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.stroke();
  text(ctx, '✕', 948, 147, 17, '#ffffff', 'center', '800');
}

export function button(ctx, x, y, w, h, label, opts = {}) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = opts.fill || 'rgba(64,48,20,0.96)';
  ctx.fill();
  ctx.strokeStyle = opts.edge || BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.fg || INK, 'center', '800');
  return { x, y, w, h, id: opts.id || label };
}

function drawBooksPanel(ctx) {
  panelShell(ctx, 'THE MARKED BOOKS', 'Four spines carry brass ribbons. The archivist hid the code in plain sight.');
  let x = 356;
  for (const book of BOOKS) {
    rr(ctx, x, 224, 118, 252, 8);
    ctx.fillStyle = book.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = book.band;
    ctx.fillRect(x, 248, 118, 8);
    ctx.fillRect(x, 444, 118, 8);
    ctx.beginPath();
    ctx.arc(x + 59, 326, 44, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = book.band;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, book.digit, x + 59, 328, 68, '#ffe9b0', 'center', '800');
    const words = book.title.split(' ');
    text(ctx, words[0], x + 59, 392, 17, INK, 'center', '800');
    text(ctx, words[1], x + 59, 414, 17, INK, 'center', '800');
    x += 138;
  }
  rr(ctx, 356, 496, 568, 76, 12);
  ctx.fillStyle = 'rgba(243,229,195,0.96)';
  ctx.fill();
  text(ctx, 'Ledger, last page:  “Wind the clock to the dusk bell — 8:25 —', W / 2, 522, 17, '#3a2a12', 'center', '700');
  text(ctx, 'and the desk drawer will give up its key.”', W / 2, 548, 17, '#3a2a12', 'center', '700');
}

function drawClockPanel(ctx, state) {
  panelShell(ctx, 'THE CLOCK DIAL', state.dialSolved
    ? 'The chime rang. Somewhere below, a drawer clicked open.'
    : 'Turn the hands to the dusk bell. Arrow keys work too.');
  const cx = 520;
  const cy = 386;
  const r = 128;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fillStyle = '#6b4a1e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f3e5c3';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const big = i % 3 === 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (big ? 26 : 16)), cy + Math.sin(a) * (r - (big ? 26 : 16)));
    ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.strokeStyle = '#3a2a12';
    ctx.lineWidth = big ? 5 : 2.5;
    ctx.stroke();
    if (big) {
      const label = i === 0 ? '12' : String(i);
      text(ctx, label, cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46), 24, '#3a2a12', 'center', '800');
    }
  }
  const hourA = ((state.dialHour % 12) + state.dialMinute / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  const minA = state.dialMinute / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourA) * 66, cy + Math.sin(hourA) * 66);
  ctx.strokeStyle = '#2c1c05';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minA) * 98, cy + Math.sin(minA) * 98);
  ctx.strokeStyle = '#8c3b2e';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fillStyle = BRASS;
  ctx.fill();
  const shown = `${state.dialHour}:${String(state.dialMinute).padStart(2, '0')}`;
  chip(ctx, `HANDS AT  ${shown}`, cx, 552, 19, INK, 'rgba(64,48,20,0.96)');
  text(ctx, 'HOUR', 782, 262, 16, DIM, 'center', '800');
  state.buttons.push(button(ctx, 700, 284, 74, 56, '−', { id: 'hour-' }));
  state.buttons.push(button(ctx, 790, 284, 74, 56, '+', { id: 'hour+' }));
  text(ctx, 'MINUTES', 782, 372, 16, DIM, 'center', '800');
  state.buttons.push(button(ctx, 700, 394, 74, 56, '−5', { id: 'min-' }));
  state.buttons.push(button(ctx, 790, 394, 74, 56, '+5', { id: 'min+' }));
  state.buttons.push(button(ctx, 700, 478, 164, 60, state.dialSolved ? '✓ CHIMED' : 'RING IT', {
    id: 'ring', fill: state.dialSolved ? 'rgba(42,127,122,0.95)' : 'rgba(150,102,24,0.98)', size: 21,
  }));
}

function drawSafePanel(ctx, state) {
  panelShell(ctx, 'THE DESK SAFE', state.safeOpen
    ? 'Open. The vault card was waiting on a bed of old receipts.'
    : 'Brass key turned. Now the keypad wants four digits.');
  rr(ctx, 372, 224, 250, 300, 16);
  ctx.fillStyle = '#3d4a4c';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(497, 340, 74, 0, Math.PI * 2);
  ctx.fillStyle = state.safeOpen ? '#ffe9b0' : '#24373b';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 5;
  ctx.stroke();
  text(ctx, state.safeOpen ? '▭' : '🔒', 497, 342, 56, state.safeOpen ? '#7a5210' : BRASS, 'center');
  text(ctx, state.safeOpen ? 'VAULT CARD TAKEN' : 'FOUR DIGITS', 497, 452, 17, INK, 'center', '800');
  text(ctx, 'SEAS · MOONS · KEYS · TIDES', 497, 482, 13.5, DIM, 'center', '600');
  // Keypad.
  const display = (state.keypadEntry + '····').slice(0, 4).split('').join(' ');
  rr(ctx, 676, 224, 232, 58, 12);
  ctx.fillStyle = '#0d1c1f';
  ctx.fill();
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, display, 792, 254, 34, '#8ff0d8', 'center', '800', 'ui-monospace, monospace');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
  keys.forEach((k, i) => {
    const kx = 676 + (i % 3) * 80;
    const ky = 298 + Math.floor(i / 3) * 62;
    state.buttons.push(button(ctx, kx, ky, 72, 54, k, {
      id: `key-${k}`, size: 22,
      fill: k === 'C' || k === '⌫' ? 'rgba(90,52,40,0.96)' : 'rgba(38,64,68,0.98)',
    }));
  });
}

function drawDoorPanel(ctx, state) {
  panelShell(ctx, 'THE VAULT DOOR', state.escaped
    ? 'Dawn, cold air, and the whole city waking up. You are out.'
    : 'Slot the vault card, then turn the great wheel three times.');
  const cx = 520;
  const cy = 388;
  rr(ctx, cx - 130, 222, 260, 332, 130);
  ctx.fillStyle = state.escaped ? '#ffe9b0' : '#1f5a52';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.wheelAngle);
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 14;
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 82, Math.sin(a) * 82);
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fillStyle = BRASS;
  ctx.fill();
  chip(ctx, `WHEEL TURNS  ${state.wheelTurns} / 3`, cx, 580, 17, INK, 'rgba(64,48,20,0.96)');
  rr(ctx, 716, 252, 196, 116, 14);
  ctx.fillStyle = state.cardSlotted ? 'rgba(42,127,122,0.95)' : 'rgba(38,52,56,0.95)';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '▭', 814, 292, 44, INK, 'center');
  text(ctx, state.cardSlotted ? 'CARD SLOTTED ✓' : 'CARD SLOT', 814, 340, 16, INK, 'center', '800');
  state.buttons.push(button(ctx, 716, 392, 196, 60, state.cardSlotted ? 'CARD IN ✓' : 'SLOT CARD', {
    id: 'slot-card', size: 19, fill: state.cardSlotted ? 'rgba(42,127,122,0.95)' : 'rgba(150,102,24,0.98)',
  }));
  state.buttons.push(button(ctx, 716, 468, 196, 60, state.escaped ? 'OPEN ✓' : 'TURN WHEEL', {
    id: 'turn-wheel', size: 19, fill: state.escaped ? 'rgba(42,127,122,0.95)' : 'rgba(150,102,24,0.98)',
  }));
}

function drawEscapeCard(ctx, state) {
  if (!state.escaped || state.panel) return;
  rr(ctx, 356, 140, 568, 410, 24);
  ctx.fillStyle = 'rgba(14,30,34,0.94)';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '☀  YOU ESCAPED  ☀', W / 2, 206, 40, INK, 'center', '800');
  text(ctx, 'The Night Archivist slips out as the dusk bell fades.', W / 2, 248, 16.5, DIM, 'center', '400');
  const stamps = state.inventory.filter((i) => i.startsWith('stamp')).length;
  const rows = [
    ['TIME', fmtTime(state.elapsed)],
    ['MOVES', String(state.moves)],
    ['HINTS USED', String(state.hintsUsed)],
    ['MOON STAMPS', `${stamps} / 3`],
    ['GRADE', state.grade],
  ];
  rows.forEach(([k, v], i) => {
    const y = 292 + i * 34;
    text(ctx, k, 470, y, 16, DIM, 'left', '700');
    text(ctx, v, 812, y, 18, i === 4 ? BRASS : INK, 'right', '800');
  });
  state.buttons.push(button(ctx, 530, 496, 220, 52, 'PLAY AGAIN (R)', { id: 'again', size: 17 }));
}

export function draw(ctx, state, t) {
  state.buttons = [];
  drawRoom(ctx, state, t);
  drawHotspots(ctx, state, t);
  drawTopBar(ctx, state);
  drawObjective(ctx, state);
  drawInventory(ctx, state);
  if (state.panel === 'books') drawBooksPanel(ctx, state);
  else if (state.panel === 'clock') drawClockPanel(ctx, state);
  else if (state.panel === 'safe') drawSafePanel(ctx, state);
  else if (state.panel === 'door') drawDoorPanel(ctx, state);
  else drawEscapeCard(ctx, state);
  if (!state.panel) drawMessage(ctx, state);
  else if (state.message) {
    ctx.font = '600 15.5px Georgia, serif';
    const w = Math.min(700, ctx.measureText(state.message).width + 40);
    rr(ctx, (W - w) / 2, 612, w, 38, 11);
    ctx.fillStyle = 'rgba(14,28,32,0.96)';
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.stroke();
    text(ctx, state.message, W / 2, 632, 15.5, INK, 'center', '600');
  }
}

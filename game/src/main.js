// The Night Archivist — game state, input, chain logic, synth audio.
// Chain: books clue -> clock dial 8:25 -> drawer brass key ->
//        safe keypad 7394 -> vault card -> slot card + 3 wheel turns -> dawn.
import { DIAL_ANSWER, KEYPAD_CODE, WHEEL_TURNS, HOTSPOTS, LORE, HINTS, GRADES } from './data.js';
import { draw, W, H } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';

function freshState() {
  return {
    roomImg: null,
    panel: null,
    hover: null,
    buttons: [],
    inventory: [],
    dialHour: 6,
    dialMinute: 40,
    dialSolved: false,
    drawerOpen: false,
    keypadEntry: '',
    safeOpen: false,
    cardSlotted: false,
    wheelTurns: 0,
    wheelAngle: 0,
    wheelTarget: 0,
    escaped: false,
    grade: '',
    moves: 0,
    hintsUsed: 0,
    hintIndex: 0,
    elapsed: 0,
    startedAt: performance.now(),
    frozen: false,
    message: 'Locked in the archive at dusk. Search the room — start with the marked books. [1–5]',
    searched: new Set(),
  };
}

let state = freshState();
const roomImg = new Image();
roomImg.src = 'assets/room.jpg';
state.roomImg = roomImg;

// ---- synth audio (no files, starts on first gesture) ----
let audio = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.05, when = 0) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + when;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration */ }
}
const sfx = {
  click: () => beep(660, 0.05, 'triangle', 0.03),
  key: () => beep(880, 0.06, 'square', 0.02),
  good: () => { beep(784, 0.16, 'sine', 0.06); beep(1047, 0.22, 'sine', 0.06, 0.12); },
  bad: () => beep(196, 0.18, 'sawtooth', 0.035),
  chime: () => { beep(659, 0.5, 'sine', 0.07); beep(988, 0.6, 'sine', 0.05, 0.18); beep(1319, 0.7, 'sine', 0.04, 0.36); },
  wheel: () => beep(147, 0.25, 'triangle', 0.07),
  dawn: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.5, 'sine', 0.06, i * 0.16)),
};

function say(msg) {
  state.message = msg;
  if (statusEl) statusEl.textContent = msg;
}

function addItem(id, msg) {
  if (!state.inventory.includes(id)) state.inventory.push(id);
  if (msg) say(msg);
}

function gradeFor() {
  const row = GRADES.find((g) => state.elapsed <= g.maxSeconds && state.hintsUsed <= g.maxHints)
    || GRADES[GRADES.length - 1];
  return row.grade;
}

function escapeNow() {
  state.escaped = true;
  state.panel = null;
  state.grade = gradeFor();
  say('The wheel gives, the door swings wide — dawn. You escaped the Night Archive.');
  sfx.dawn();
  try {
    const best = Number(localStorage.getItem('night-archivist-best') || 0);
    if (!best || state.elapsed < best) localStorage.setItem('night-archivist-best', String(Math.floor(state.elapsed)));
  } catch { /* private mode */ }
}

// ---- hotspot actions ----
function openHotspot(id) {
  state.moves += 1;
  sfx.click();
  if (id === 'books') {
    state.panel = 'books';
    if (!state.inventory.includes('magnifier')) {
      addItem('magnifier');
      say('A magnifier was tucked between the marked books. Taken.');
    } else {
      say('Seven Seas, Three Moons, Nine Keys, Four Tides — and the ledger names 8:25.');
    }
    return;
  }
  if (id === 'clock') {
    state.panel = 'clock';
    say(state.dialSolved ? 'The clock rests at 8:25. The drawer below is free.' : 'The clock is stopped. The ledger named a time…');
    return;
  }
  if (id === 'desk') {
    if (!state.dialSolved) {
      say('The desk drawer is locked fast. Something in this room releases it.');
      sfx.bad();
    } else if (!state.inventory.includes('brassKey')) {
      state.drawerOpen = true;
      addItem('brassKey', 'The freed drawer holds a brass key. Taken — it fits the desk safe.');
      sfx.good();
    } else {
      say('The drawer is empty now, except for pencil stubs and string.');
    }
    return;
  }
  if (id === 'safe') {
    if (!state.inventory.includes('brassKey')) {
      say('The desk safe needs its brass key before the keypad wakes.');
      sfx.bad();
      return;
    }
    state.panel = 'safe';
    say(state.safeOpen ? 'The safe stands open.' : 'Key turned. Four digits: seas, moons, keys, tides.');
    return;
  }
  if (id === 'door') {
    state.panel = 'door';
    say(state.escaped ? 'Open to the dawn.' : 'A card slot and a great wheel. Both want attention, in that order.');
    return;
  }
  // Lore + hidden stamps.
  const stampFor = { globe: 'stamp1', basket: 'stamp2', fern: 'stamp3' };
  if (stampFor[id] && !state.inventory.includes(stampFor[id])) {
    addItem(stampFor[id]);
    sfx.good();
  }
  state.searched.add(id);
  say(LORE[id] || 'Nothing but dust and good intentions.');
}

// ---- panel button actions ----
function pressButton(id) {
  state.moves += 1;
  if (id === 'again') { reset(); return; }
  if (id === 'hour+' || id === 'hour-') {
    state.dialHour = ((state.dialHour + (id === 'hour+' ? 1 : 11) - 1) % 12) + 1;
    sfx.key();
    say(`Hour hand at ${state.dialHour}.`);
    return;
  }
  if (id === 'min+' || id === 'min-') {
    state.dialMinute = (state.dialMinute + (id === 'min+' ? 5 : 55)) % 60;
    sfx.key();
    say(`Minute hand at ${String(state.dialMinute).padStart(2, '0')}.`);
    return;
  }
  if (id === 'ring') {
    if (state.dialSolved) { say('Already chimed. The drawer is free — check the desk.'); return; }
    if (state.dialHour === DIAL_ANSWER.hour && state.dialMinute === DIAL_ANSWER.minute) {
      state.dialSolved = true;
      say('🔔 The dusk bell chimes 8:25 — below, the desk drawer clicks open. [3]');
      sfx.chime();
    } else {
      say(`A dull thunk. ${state.dialHour}:${String(state.dialMinute).padStart(2, '0')} is not the dusk bell.`);
      sfx.bad();
    }
    return;
  }
  if (id.startsWith('key-')) {
    const k = id.slice(4);
    if (state.safeOpen) { say('The safe is already open.'); return; }
    if (k === 'C') state.keypadEntry = '';
    else if (k === '⌫') state.keypadEntry = state.keypadEntry.slice(0, -1);
    else if (state.keypadEntry.length < 4) state.keypadEntry += k;
    sfx.key();
    if (state.keypadEntry.length === 4) {
      if (state.keypadEntry === KEYPAD_CODE) {
        state.safeOpen = true;
        addItem('vaultCard', '✓ 7-3-9-4. The safe sighs open — vault card taken. Now the door. [5]');
        sfx.good();
      } else {
        state.elapsed += 10;
        state.keypadEntry = '';
        say('✗ Wrong code. The keypad sulks for ten seconds. (+10s)');
        sfx.bad();
      }
    }
    return;
  }
  if (id === 'slot-card') {
    if (state.cardSlotted) { say('The card is already slotted, humming faintly.'); return; }
    if (!state.inventory.includes('vaultCard')) {
      say('No card to slot. The desk safe is keeping it.');
      sfx.bad();
      return;
    }
    state.cardSlotted = true;
    say('The card slots home. The great wheel unlocks with a deep clunk.');
    sfx.good();
    return;
  }
  if (id === 'turn-wheel') {
    if (state.escaped) return;
    if (!state.cardSlotted) {
      say('The wheel will not budge. Card first, then muscle.');
      sfx.bad();
      return;
    }
    state.wheelTurns += 1;
    state.wheelTarget += (Math.PI * 2) / WHEEL_TURNS;
    sfx.wheel();
    if (state.wheelTurns >= WHEEL_TURNS) escapeNow();
    else say(`The wheel groans around… ${state.wheelTurns} of ${WHEEL_TURNS} turns.`);
  }
}

function useHint() {
  const idx = Math.min(state.hintIndex, HINTS.length - 1);
  state.hintsUsed += 1;
  state.hintIndex += 1;
  say(`💡 ${HINTS[idx]}`);
  sfx.click();
}

function reset() {
  const img = state.roomImg;
  state = freshState();
  state.roomImg = img;
  say('Locked in the archive at dusk. Search the room — start with the marked books. [1–5]');
}

// ---- staged screenshot states (deterministic, timer frozen) ----
function stageShot(name) {
  state.frozen = true;
  if (name === 'cover') {
    state.elapsed = 42;
    state.moves = 3;
    state.inventory = ['magnifier'];
    say('Locked in the archive at dusk. Three locks between you and dawn.');
  } else if (name === 'clue') {
    state.elapsed = 96;
    state.moves = 7;
    state.inventory = ['magnifier'];
    state.panel = 'books';
    say('In plain sight: 7 Seas · 3 Moons · 9 Keys · 4 Tides — and the dusk bell, 8:25.');
  } else if (name === 'keypad') {
    state.elapsed = 188;
    state.moves = 16;
    state.inventory = ['magnifier', 'brassKey', 'stamp1'];
    state.dialHour = 8;
    state.dialMinute = 25;
    state.dialSolved = true;
    state.drawerOpen = true;
    state.keypadEntry = '739';
    state.panel = 'safe';
    say('Key turned. Three digits in — seas, moons, keys… one tide to go.');
  } else if (name === 'escape') {
    state.elapsed = 264;
    state.moves = 24;
    state.inventory = ['magnifier', 'brassKey', 'vaultCard', 'stamp1', 'stamp2'];
    state.dialHour = 8;
    state.dialMinute = 25;
    state.dialSolved = true;
    state.safeOpen = true;
    state.cardSlotted = true;
    state.wheelTurns = 3;
    state.wheelAngle = Math.PI * 2;
    state.wheelTarget = Math.PI * 2;
    state.escaped = true;
    state.grade = gradeFor();
    say('The wheel gives, the door swings wide — dawn. You escaped the Night Archive.');
  }
}
if (shot) stageShot(shot);

// ---- input ----
function toRoom(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointermove', (ev) => {
  const p = toRoom(ev);
  const hs = HOTSPOTS.find((h) => Math.hypot(h.x - p.x, h.y - p.y) <= Math.max(h.r, 26));
  state.hover = hs ? hs.id : null;
});

canvas.addEventListener('pointerdown', (ev) => {
  const p = toRoom(ev);
  if (state.panel) {
    if (Math.hypot(p.x - 948, p.y - 146) <= 24) {
      state.panel = null;
      sfx.click();
      return;
    }
    const btn = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (btn) pressButton(btn.id);
    return;
  }
  const btn = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  if (p.y > H - 68) {
    if (p.x >= 1096 && p.x <= 1172) useHint();
    else if (p.x >= 1182) reset();
    return;
  }
  const hs = HOTSPOTS
    .filter((h) => Math.hypot(h.x - p.x, h.y - p.y) <= h.r)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  if (hs) openHotspot(hs.id);
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === 'Escape') { state.panel = null; return; }
  if (k === 'h' || k === 'H') { useHint(); return; }
  if (k === 'r' || k === 'R') { reset(); return; }
  if (state.panel === 'clock') {
    if (k === 'ArrowUp') pressButton('hour+');
    else if (k === 'ArrowDown') pressButton('hour-');
    else if (k === 'ArrowRight') pressButton('min+');
    else if (k === 'ArrowLeft') pressButton('min-');
    else if (k === 'Enter') pressButton('ring');
    return;
  }
  if (state.panel === 'safe' && /^[0-9]$/.test(k)) { pressButton(`key-${k}`); return; }
  if (state.panel === 'door' && (k === 'Enter' || k === ' ')) {
    pressButton(state.cardSlotted ? 'turn-wheel' : 'slot-card');
    return;
  }
  if (!state.panel) {
    const hs = HOTSPOTS.find((h) => h.key === k);
    if (hs) openHotspot(hs.id);
  }
});

// ---- main loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen && !state.escaped) state.elapsed += dt;
  state.wheelAngle += (state.wheelTarget - state.wheelAngle) * Math.min(1, dt * 5);
  draw(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Probe handle for playtest bots and reviewers.
window.__nightArchivist = {
  get state() {
    return {
      panel: state.panel,
      inventory: [...state.inventory],
      dial: `${state.dialHour}:${String(state.dialMinute).padStart(2, '0')}`,
      dialSolved: state.dialSolved,
      safeOpen: state.safeOpen,
      cardSlotted: state.cardSlotted,
      wheelTurns: state.wheelTurns,
      escaped: state.escaped,
      grade: state.grade,
      moves: state.moves,
      hintsUsed: state.hintsUsed,
      elapsed: Math.floor(state.elapsed),
      message: state.message,
    };
  },
  open: openHotspot,
  press: pressButton,
  hint: useHint,
  reset,
};

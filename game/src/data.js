// The Night Archivist — room data: locks, clues, hotspots, items, lore.
// One room, one frame. Three locks chained so each answer feeds the next:
//   LOCK 1  the wall-clock dial, set to the dusk bell, frees the desk drawer
//   LOCK 2  the desk safe keypad, code hidden in plain sight on book spines
//   LOCK 3  the vault door: card from the safe, then turn the great wheel

export const TITLE = 'THE NIGHT ARCHIVIST';
export const SUBTITLE = 'One lamplit archive · three locks · out before the lamps die';

export const DIAL_ANSWER = { hour: 8, minute: 25 };   // the dusk bell
export const KEYPAD_CODE = '7394';                    // 7 Seas · 3 Moons · 9 Keys · 4 Tides
export const WHEEL_TURNS = 3;

export const LOCKS = [
  { id: 'dial',   name: 'LOCK 1 · CLOCK DIAL',  hint: 'The ledger names the dusk bell. Set the clock hands to it.' },
  { id: 'keypad', name: 'LOCK 2 · SAFE KEYPAD', hint: 'Four marked books, read left to right, are the safe code.' },
  { id: 'door',   name: 'LOCK 3 · VAULT DOOR',  hint: 'Slot the vault card, then turn the wheel three times.' },
];

export const BOOKS = [
  { title: 'SEVEN SEAS',   digit: '7', color: '#8c3b2e', band: '#e8b34b' },
  { title: 'THREE MOONS',  digit: '3', color: '#20555e', band: '#e8b34b' },
  { title: 'NINE KEYS',    digit: '9', color: '#4a3566', band: '#e8b34b' },
  { title: 'FOUR TIDES',   digit: '4', color: '#2e5e3a', band: '#e8b34b' },
];

export const ITEMS = {
  magnifier: { name: 'Magnifier',   icon: '◎', blurb: 'Makes faint ink readable.' },
  brassKey:  { name: 'Brass Key',   icon: '⚷', blurb: 'From the freed desk drawer.' },
  vaultCard: { name: 'Vault Card',  icon: '▭', blurb: 'Punched brass, still warm.' },
  stamp1:    { name: 'Moon Stamp',  icon: '☾', blurb: 'Hidden by the globe.' },
  stamp2:    { name: 'Moon Stamp',  icon: '☾', blurb: 'Hidden in the scroll basket.' },
  stamp3:    { name: 'Moon Stamp',  icon: '☾', blurb: 'Hidden under the fern.' },
};

// Hotspots in 1280x720 room coordinates, matched to the painted room.
export const HOTSPOTS = [
  { id: 'books',  label: 'MARKED BOOKS', x: 150,  y: 250, r: 92,  key: '1' },
  { id: 'clock',  label: 'CLOCK DIAL',   x: 463,  y: 178, r: 62,  key: '2' },
  { id: 'desk',   label: 'DESK DRAWER',  x: 560,  y: 548, r: 66,  key: '3' },
  { id: 'safe',   label: 'SAFE KEYPAD',  x: 766,  y: 414, r: 58,  key: '4' },
  { id: 'door',   label: 'VAULT DOOR',   x: 1052, y: 330, r: 104, key: '5' },
  { id: 'globe',  label: 'GLOBE',        x: 430,  y: 330, r: 34,  key: '' },
  { id: 'basket', label: 'SCROLLS',      x: 355,  y: 585, r: 44,  key: '' },
  { id: 'fern',   label: 'FERN',         x: 1148, y: 610, r: 48,  key: '' },
  { id: 'window', label: 'WINDOW',       x: 705,  y: 225, r: 62,  key: '' },
  { id: 'lamp',   label: 'LAMPS',        x: 812,  y: 92,  r: 36,  key: '' },
  { id: 'map',    label: 'DESK MAP',     x: 620,  y: 462, r: 52,  key: '' },
  { id: 'ladder', label: 'LADDER',       x: 130,  y: 470, r: 52,  key: '' },
];

export const LORE = {
  globe:  'The globe spins to a painted sea with no name. A moon stamp was taped beneath it.',
  basket: 'Shipping scrolls, 1911. Rolled inside one: a moon stamp, still gummed.',
  fern:   'The fern is plastic. The moon stamp under its pot is not.',
  window: 'Dusk over the rooftops. The bell will ring when the clock says so — not before.',
  lamp:   'Edison bulbs, rewired by someone patient. They hum in B-flat.',
  map:    'A harbour chart. Four tides are circled, again and again, in green ink.',
  ladder: 'The ladder rolls true. Someone tall shelved the marked books at eye height.',
};

export const HINTS = [
  'Start with the marked books on the left shelf — the archivist hid everything in plain sight.',
  'The ledger in the book panel names a time. The clock dial wants exactly that time.',
  'Drawer freed? Take the brass key, then read the four book titles as digits for the safe.',
  'Card in hand: open the vault door panel, slot the card, and turn the wheel three times.',
];

export const GRADES = [
  { grade: 'S · MASTER ARCHIVIST', maxSeconds: 150, maxHints: 0 },
  { grade: 'A · NIGHT ARCHIVIST',  maxSeconds: 300, maxHints: 1 },
  { grade: 'B · LAMP-LIGHTER',     maxSeconds: 540, maxHints: 3 },
  { grade: 'C · OUT, EVENTUALLY',  maxSeconds: 1e9, maxHints: 99 },
];

export const DEPTH_LINE = '3 locks · 12 hotspots · 6 clues · 3 hidden stamps · 4 grades';

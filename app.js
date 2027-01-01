import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0/+esm';

/* ============================================================
   1. Small helpers and saved settings
   ============================================================ */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FILES = 'abcdefgh';
const START = new Chess().fen();
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('review.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('review.' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const THEMES = {
  Brown: ['#edd6b0', '#b88762'], Green: ['#ebecd0', '#739552'], Blue: ['#eae9d2', '#4b7399'],
  Gray: ['#dcdcdc', '#8f8f8f'], Purple: ['#f0f1f0', '#8476ba']
};
const settings = Object.assign({
  theme: 'Brown', speed: 200, sound: true, coords: true, bar: true, arrows: true, nextArrow: false,
  lines: 3, liveDepth: 28, depth: 16, me: 'alfanhoshang', photos: true
}, store.get('settings', {}));
if (!settings.me || settings.me === 'hikaru') settings.me = 'alfanhoshang';
if (![12, 16, 20].includes(settings.depth)) settings.depth = 16;

function applySettings() {
  const [l, d] = THEMES[settings.theme] || THEMES.Brown, s = document.documentElement.style;
  s.setProperty('--light', l); s.setProperty('--dark', d); s.setProperty('--speed', settings.speed + 'ms');
  $('coords').hidden = !settings.coords;
  $('bar').style.visibility = settings.bar ? '' : 'hidden';
  store.set('settings', settings);
}

let toastTimer;
function toast(t) {
  $('toast').textContent = t; $('toast').classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 2200);
}

/* ============================================================
   2. Artwork: pieces, icons, coach
   ============================================================ */
// A piece is a list of groups. Parts inside one group melt together into a single outline.
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
const ballShade = (x, y) => `M${x + 3.5} ${y - 9}q4 10-6 18h13v-18z`;
const BASE = { parts: ['M21 89v-5c0-7 3.500-11 11-11.600 12-1 24-1 36 0 7.500.6 11 4.600 11 11.600v5z'] };
const SHAPE = {
  p: [{
    parts: ['M44 53h12c.5 9 4.500 14.500 11 19 6 4 8.500 9 8.500 17h-51c0-8 2.500-13 8.500-17 6.500-4.500 10.500-10 11-19z', 'M43 45h14l8.500 5.800-2.500 5H37l-2.500-5z', disc(50, 36, 12.8)],
    shade: ['M57 21c5 11 1 19-7 25h16V21z', 'M44.500 57h12c1 8 5 12.500 10 16.500-11-2-17-7-22-16.500z', 'M59 45l-1.500 12H68V45z']
  }],
  r: [
    { parts: ['M33 40h34l4 34H29z'], shade: ['M46 40h26v35h-9c0-15-3-28-17-35z'] },
    { parts: ['M25.500 20.500l10-2.700 1.700 9.700h5.600l.9-11h12.600l.9 11h5.600l1.700-9.700 10 2.700L73 34c-.6 4.500-3 7-6.500 7.500-11-1.300-22-1.300-33 0-3.500-.5-5.900-3-6.500-7.500z'], shade: ['M69.500 17c.5 12 0 20-5.500 26h14V17z'] }, BASE],
  n: [{
    parts: ['M39 10.800c1.300-.7 2.600 0 3.600 1.300l5 6.400C66.500 19.800 79 35 79 54.500c0 7.500-1.700 13.500-3.700 19.500H32.500c2-11.500 17.800-15.500 17.800-25.500 0-1.200-.2-2.300-.7-3.300-3.800 4.700-8.300 6.800-14 7.100l-3.700 4.900c-1 1.300-2.100 1.700-3.600 1.300l-8.400-2.500c-3.600-1.300-4.800-4.900-2.700-8L27.800 36c1.800-6 3.700-10.700 8.200-15 .1-4 .8-8.300 3-10.200z'],
    shade: ['M62 18c14 18 11 38-3 57h26V18z', 'M53.500 37c-1 3.500-2.500 6-4.500 8l1.500 5c3-4 4-8.500 3-13z', 'M33.500 48.500c-1.500 2 .5 3.500 3.500 4l-3 5c-2-2.500-3-6-.5-9z'],
    eye: 'M35.300 33c.6-4 3.700-6.300 6.300-4.900 2.300 1.300.3 4.400-2.900 4.200-1.300-.1-2.400.1-3.400.7z'
  }, BASE],
  b: [{
    parts: ['M49.300 9a7.300 7.300 0 0 1 6.400 10.800C49.500 27 45.700 38 45.200 51.300h8.300c.1-10 1.700-18.500 5.300-25.500C68 34.500 72.600 42.500 72.600 52c0 8.800-4 16-10 22H36.400c-6-6-10-13.200-10-22 0-12 7.200-22 17.600-30.700A7.300 7.300 0 0 1 49.300 9z'],
    shade: ['M66 28c5 19 0 35-15 46h26V28z', 'M45.200 52c-4-9-3-19 4-27l4-2c-5 9-7 18-7.500 29z', 'M54 7c2 5 0 9-5 13h10V7z']
  }, BASE],
  q: [{
    parts: ['M17 38l14 36h38l14-36-4-2-14.300 14.500L63.500 22h-5L50 45.500 41.500 22h-5l-1.200 28.500L21 36z', disc(18.8, 35, 7.3), disc(38.3, 19.5, 7.6), disc(61.700, 19.5, 7.6), disc(81.2, 35, 7.3)],
    shade: ['M83 40C76 55 68 67 53 74h22z', ballShade(18.8, 35), ballShade(38.3, 19.5), ballShade(61.7, 19.5), ballShade(81.2, 35)]
  }, BASE],
  k: [{
    parts: ['M50 33.500C41 28.800 32 28 25.500 29.800 16 32.500 10.800 40 11.800 49c1 9.500 10.200 16 17.200 25h42c7-9 16.200-15.500 17.200-25 1-9-4.200-16.500-13.700-19.200C68 28 59 28.800 50 33.500zM43.500 45.500v15.800h-4.800c-3-4.300-10.700-8-10.700-13.300 0-6 9.500-7 15.500-2.500zM56.500 45.500v15.800h4.800c3-4.300 10.700-8 10.700-13.300 0-6-9.500-7-15.500-2.500z', 'M44.800 8.800h10.400v6.700h6.600v9.800h-6.300L57 34H43l1.500-8.700h-6.300v-9.800h6.600z'],
    shade: ['M80 30c8 19-2 31-16 44h12l17-20V30z', 'M28 47c0-7 9-8 16-3l-1 3c-5-4-12-4-15 0z']
  }, BASE]
};
// Final proportions: narrows a path around the middle of the square. Round parts stay round.
function slim(d, k, move = 0) {
  if (/^M[\d.-]+ [\d.-]+a/.test(d) && !/[clqv]/i.test(d)) return d.replace(/^M([\d.-]+) /, (_, x) => { const r = +d.match(/a([\d.]+)/)[1]; return `M${+(50 + (+x + r - 50) * k + move - r).toFixed(2)} `; });
  let out = '', first = true;
  for (const [, cmd, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) || []).map(Number), abs = cmd < 'a' || first;
    const x = v => +((abs ? 50 + (v - 50) * k + move : v * k)).toFixed(2), c = cmd.toLowerCase();
    if (c === 'h') n.forEach((v, i) => n[i] = x(v));
    else if (c === 'a') for (let i = 0; i < n.length; i += 7) { n[i] = +(n[i] * k).toFixed(2); n[i + 5] = x(n[i + 5]); }
    else if (c !== 'v' && c !== 'z') for (let i = 0; i < n.length; i += 2) n[i] = x(n[i]);
    out += cmd + n.join(' '); first = false;
  }
  return out;
}
const K = { p: [.945, 0], r: [.93, 0], n: [1, .8, .935, 2.5], b: [.935, 0], q: [.95, 0], k: [.965, 0, .935, 0] };
for (const [t, [k, m, bk = k, bm = m]] of Object.entries(K)) {
  SHAPE[t] = SHAPE[t].map(g => { const a = g === BASE ? [bk, bm] : [k, m], f = l => l?.map(d => slim(d, ...a)); return { parts: f(g.parts), shade: f(g.shade), eye: g.eye && slim(g.eye, ...a), base: g === BASE }; });
}
const INK = {
  w: { fill: '#f9f9f9', shade: '#d2d1cf', line: '#3c3b39', edge: '#ffffff' },
  b: { fill: '#5b5a57', shade: '#464542', line: '#1f1e1c', edge: '#8d8a87' }
};
const paths = (list, attr) => list.map(d => `<path fill-rule="evenodd" clip-rule="evenodd" d="${d}" ${attr}/>`).join('');
// Flat version: the outline goes first and the fill covers its inner half.
const flat = (type, fill, line, w) => SHAPE[type].map(g => paths(g.parts, `fill="${line}" stroke="${line}" stroke-width="${w * 2}" stroke-linejoin="round"`) + paths(g.parts, `fill="${fill}"`)).join('');

// Full version for the board: outline, lit edge, main colour, then shading.
function pieceSvg(color, type) {
  const c = INK[color];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="240" height="240">' + SHAPE[type].map((g, i) =>
    `<clipPath id="c${i}">${paths(g.parts, '')}</clipPath>${paths(g.parts, `fill="none" stroke="${c.line}" stroke-width="4.200" stroke-linejoin="miter"`)}<g clip-path="url(#c${i})"><path d="M0 0h100v100H0z" fill="${c.edge}"/><g transform="translate(${g.base ? '0 2.200' : '1.300 1'})">${paths(g.parts, `fill="${c.fill}"`)}</g>${paths(g.shade || [], `fill="${c.shade}"`)}</g>${g.eye ? `<path d="${g.eye}" fill="${c.line}"/>` : ''}`).join('') + '</svg>';
}
const PIECE = {};
for (const c of 'wb') for (const t of 'pnbrqk') PIECE[c + t] = 'data:image/svg+xml,' + encodeURIComponent(pieceSvg(c, t));

// Small one-colour figures for move text: solid for White, outlined for Black.
function fig(color, type) {
  const solid = color === 'w';
  return `<svg class="fig" viewBox="4 4 92 92" aria-hidden="true">${solid ? SHAPE[type].map(g => paths(g.parts, 'fill="currentColor"')).join('') : flat(type, 'var(--figbg,#262522)', 'currentColor', 4.5)}</svg>`;
}
const takenSvg = (color, type) => `<svg viewBox="0 0 100 100">${color === 'w' ? flat(type, '#f4f4f3', '#302e2b', 3) : flat(type, '#45423f', '#a09e9b', 3)}</svg>`;
const figSan = (san, color) => /^[KQRBN]/.test(san) ? fig(color, san[0].toLowerCase()) + esc(san.slice(1)) : esc(san);

const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const sf = d => `<svg viewBox="0 0 24 24" fill="currentColor">${d}</svg>`;
const ICON = {
  gear: sf('<path fill-rule="evenodd" d="M10.200 2h3.600l.5 2.800 1.700.7L18.300 4l2.500 2.500-1.500 2.400.7 1.700 2.800.6v3.600l-2.800.5-.7 1.700 1.500 2.300-2.500 2.500-2.300-1.500-1.700.7-.5 2.700h-3.600l-.6-2.700-1.700-.7-2.300 1.500-2.500-2.500 1.500-2.300-.7-1.700-2.800-.5v-3.600l2.800-.6.7-1.700-1.500-2.400L5.600 4l2.300 1.500 1.700-.7zM12 8.600a3.900 3.900 0 1 0 0 7.800 3.900 3.900 0 0 0 0-7.800z"/>'),
  flip: sv('<path d="M7 20V5M3.500 8.500L7 5l3.500 3.500M17 4v15M13.500 15.500L17 19l3.500-3.500"/>'),
  scan: sv('<circle cx="10.500" cy="10.500" r="7.800"/><path d="M16.500 16.500L21 21" stroke-width="3.200"/><path d="M10.500 6.200h4.300v4.300h-4.300zM6.200 10.500h4.300v4.300H6.200z" fill="currentColor" stroke="none"/>'),
  games: sf('<path d="M2 6.500h12v12H4a2 2 0 0 1-2-2zM15.300 8.500H22l-1.600 8.800a1.500 1.500 0 0 1-1.500 1.200h-3.600zM2 2.500h3v3H2zM8 2.500h3v3H8zM5 4h3v2H5zM11 4h3v2h-3z"/>'),
  compass: sv('<circle cx="12" cy="12" r="9.200"/><path d="M16.200 7.800l-2.600 5.800-5.800 2.600 2.600-5.800z" fill="currentColor" stroke-width="1"/>'),
  heart: sv('<path d="M12 20.300C5.500 15.500 2.500 12 2.500 8.300A5 5 0 0 1 7.500 3.500c2 0 3.600 1 4.500 2.700.9-1.700 2.500-2.700 4.500-2.700a5 5 0 0 1 5 4.800c0 3.700-3 7.200-9.500 12z"/>'),
  back: sv('<path d="M20.500 12H4M10.500 5L3.700 12l6.800 7"/>', 'style="stroke-width:3"'),
  first: sv('<path d="M6 4.500v15M17.500 5L10 12l7.500 7"/>', 'style="stroke-width:3"'), last: sv('<path d="M18 4.500v15M6.500 5L14 12l-7.500 7"/>', 'style="stroke-width:3"'),
  prev: sv('<path d="M15.500 4.500L8.500 12l7 7.500"/>', 'style="stroke-width:3.200"'), next: sv('<path d="M8.500 4.500l7 7.500-7 7.500"/>', 'style="stroke-width:3.200"'),
  play: sf('<path d="M6.500 3.800v16.400c0 .7.700 1 1.200.7l12.400-8.200c.5-.3.500-1 0-1.300L7.700 3.100c-.5-.3-1.200 0-1.200.7z"/>'), pause: sf('<path d="M5.500 4h4.500v16H5.500zM14 4h4.500v16H14z"/>'),
  arrow: sv('<path d="M3 12h16M13 5l7 7-7 7"/>', 'style="stroke-width:3.400"'),
  bulb: sf('<path d="M12 2a6.700 6.700 0 0 0-6.700 6.700c0 2.800 1.600 4.300 2.700 5.800.5.700.8 1.400.8 2.200h6.400c0-.8.3-1.500.8-2.200 1.100-1.500 2.700-3 2.700-5.800A6.700 6.700 0 0 0 12 2zM8.800 18h6.400v1.700a2.300 2.300 0 0 1-2.300 2.300h-1.800a2.300 2.300 0 0 1-2.300-2.300z"/>'),
  starc: sf('<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4l1.800 3.900 4.300.5-3.200 2.900.9 4.200-3.800-2.100-3.800 2.100.9-4.200-3.200-2.900 4.300-.5z"/>'),
  share: sv('<path d="M18.500 4.500L6 12l12.500 7.500"/><circle cx="18.500" cy="4.800" r="2" fill="currentColor"/><circle cx="6" cy="12" r="2.200" fill="currentColor"/><circle cx="18.500" cy="19.200" r="2" fill="currentColor"/>'),
  save: sf('<path d="M8 2h6v3H8zM3 7h5v10h4v4H3zM15 5h6v5h-6zM10 7h4v4h-1v3h-3z"/><path fill-rule="evenodd" d="M17.500 11.500a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-.8 2h1.600v2.200h2.200v1.600h-2.200v2.200h-1.600v-2.200h-2.200v-1.600h2.200z"/>'),
  dots: sf('<circle cx="4.500" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19.500" cy="12" r="2.200"/>'),
  down: sf('<path d="M4 7.500h16L12 18z"/>'), up: sv('<path d="M4.500 15.500L12 8.500l7.500 7"/>', 'style="stroke-width:3.400"'),
  clock: sv('<circle cx="12" cy="12" r="9.300"/><path d="M12 6.500V12l3.500 2.500"/>'),
  book: sf('<path fill-rule="evenodd" d="M6 2h13v17H7a1 1 0 0 0 0 2h12v1H6.500A2.500 2.500 0 0 1 4 19.500V4a2 2 0 0 1 2-2zm6.500 4.500a2 2 0 0 0-1.200 3.600L10.500 14h4l-.8-3.900a2 2 0 0 0-1.200-3.600z"/>'),
  bars: sf('<path d="M3 13h4.500v8H3zM9.800 8h4.500v13H9.800zM16.500 3H21v18h-4.500z"/>'),
  close: sv('<path d="M5 5l14 14M19 5L5 19"/>', 'style="stroke-width:3"'),
  crown: sf('<path d="M10.500 1.500h3v2h2v2.600h-2V8.300c1-.9 2.400-1.300 3.900-1.100 3 .4 4.700 3 4 5.700-.5 2-2 3-3.200 4.100H5.800c-1.200-1.100-2.700-2.100-3.200-4.100-.7-2.700 1-5.300 4-5.700 1.500-.2 2.900.2 3.900 1.100V6.100h-2V3.500h2zM5.500 18.300h13v3.700h-13z"/>'),
  review: sf('<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4l1.800 3.900 4.300.5-3.200 2.900.9 4.200-3.800-2.100-3.800 2.100.9-4.200-3.200-2.900 4.300-.5z"/>'),
  mine: sf('<path d="M4 3h16a1.500 1.500 0 0 1 1.500 1.500v3h-19v-3A1.500 1.500 0 0 1 4 3zM2.500 9.500h19v4.500h-19zM2.500 16h19v3.500A1.500 1.500 0 0 1 20 21H4a1.500 1.500 0 0 1-1.500-1.500z"/>'),
  puzzle: sf('<path d="M9.800 5.200a2.600 2.600 0 1 1 4.800 0H19a1.500 1.500 0 0 1 1.500 1.500v4.200a2.700 2.700 0 1 0 0 5V20a1.500 1.500 0 0 1-1.500 1.500h-4.300a2.700 2.700 0 1 0-5 0H5A1.500 1.500 0 0 1 3.500 20v-4.200a2.600 2.600 0 1 0 0-4.800V6.700A1.500 1.500 0 0 1 5 5.200z"/>'),
  rapid: sv('<circle cx="12" cy="13.500" r="8"/><path d="M12 9v4.500l2.500 2M9.500 2.500h5"/>'), blitz: sf('<path d="M14 1.500L4.500 13.800H11L9.500 22.500 19.500 9.800H13z"/>'),
  bullet: sf('<path d="M3 21l1.500-6.500 4.800 4.800zM6 12.800l7-8c2-2 5.500-2.500 8-2.300.2 2.500-.3 6-2.300 8l-8 7z"/>'), daily: sv('<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M5 19l1.700-1.700M17.300 6.700L19 5"/>'),
  versus: sf('<path fill-rule="evenodd" d="M4 3h16a2 2 0 0 1 2 2v10.500a2 2 0 0 1-2 2h-5.500V19H17v2.200H7V19h2.500v-1.500H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm8 2.300a2.300 2.300 0 0 0-1.500 4.050l-.9.650v1h1.200c-.1 1.500-.7 2.300-1.700 3v1.300h5.800V14c-1-.7-1.600-1.500-1.700-3h1.200v-1l-.9-.650A2.300 2.300 0 0 0 12 5.300z"/>'),
  undo: sv('<path d="M8.500 4.500L3.500 9.500l5 5M4 9.500h10a5.500 5.500 0 0 1 0 11h-3"/>', 'style="stroke-width:2.800"'),
  flag: sf('<path d="M5 2.500h2.200v1.200h12.300l-3.300 4.800 3.300 4.800H7.200v8.200H5z"/>'),
  none: ''
};

// Move labels: colour, name and round icon.
const star = '<path d="M12 4.800l2.100 4.600 5 .6-3.700 3.400 1 4.900L12 15.800l-4.400 2.500 1-4.900L4.900 10l5-.6z" fill="#fff"/>';
const bang = x => `<path d="M${x - 1.5} 5.500h3l-.45 8h-2.100z" fill="#fff"/><circle cx="${x}" cy="16.800" r="1.600" fill="#fff"/>`;
const ask = x => `<path d="M${x - 2.7} 8.700a2.700 2.700 0 1 1 4.300 2.200c-1 .7-1.600 1.200-1.600 2.700" fill="none" stroke="#fff" stroke-width="2.200"/><circle cx="${x}" cy="16.900" r="1.500" fill="#fff"/>`;
const CLS = {
  brilliant: ['Brilliant', '#26c2a3', bang(9.4) + bang(14.6)],
  great: ['Great', '#749bbf', bang(12)],
  tricky: ['Tricky', '#7c5cf0', bang(8.4) + ask(14.4)],
  book: ['Book', '#d5a47d', '<path d="M11.300 8C9.500 6.900 7.500 6.600 5.300 6.800v9.600c2.200-.2 4.200.1 6 1.200zM12.700 8c1.800-1.100 3.800-1.400 6-1.200v9.600c-2.200-.2-4.200.1-6 1.200z" fill="#fff"/>'],
  best: ['Best', '#81b64c', star],
  excellent: ['Excellent', '#81b64c', '<path d="M5.500 11h2.700v7H5.500zM9.200 11l2.600-5.800c1.500 0 2.200 1 2 2.400l-.4 2.400h3.800c1 0 1.700.9 1.500 1.900l-1 4.700c-.2.900-.9 1.400-1.700 1.400H9.200z" fill="#fff"/>'],
  good: ['Good', '#95b776', '<path d="M6.200 12.300l4 4 7.800-8.300" fill="none" stroke="#fff" stroke-width="2.900"/>'],
  inaccuracy: ['Inaccuracy', '#f7c631', ask(9) + bang(15.5)],
  mistake: ['Mistake', '#ffa459', ask(12)],
  miss: ['Miss', '#ff7769', '<path d="M7.500 7.500l9 9M16.500 7.500l-9 9" stroke="#fff" stroke-width="3"/>'],
  blunder: ['Blunder', '#fa412d', ask(8.3) + ask(15.5)]
};
const round = (color, glyph) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${color}"/><path d="M0 12a12 12 0 0 0 24 0 12 11 0 0 1-24 0z" fill="#000" opacity=".1"/>${glyph}</svg>`;
const clsIcon = c => round(CLS[c][1], CLS[c][2]);
const crownGlyph = '<path d="M5.500 7.800l3.200 2.700L12 6l3.300 4.500 3.200-2.700-1 8.700h-11z" fill="#fff" stroke="#fff" stroke-linejoin="round"/>';
const kingDown = `<g transform="rotate(-90 12 12) translate(5 5) scale(.14)">${SHAPE.k.map(g => paths(g.parts, 'fill="#fff"')).join('')}</g><path d="M14 7.500v9" stroke="#fa412d" stroke-width="0"/>`;
const END = {
  win: round('#81b64c', crownGlyph), mate: round('#e02828', kingDown),
  resign: round('#e02828', '<path d="M8 5.500v13" stroke="#fff" stroke-width="2"/><path d="M9 6h8l-2 3 2 3H9z" fill="#fff"/>'),
  time: round('#e02828', '<circle cx="12" cy="12" r="5.800" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 9v3.300h2.400" fill="none" stroke="#fff" stroke-width="1.800"/>'),
  draw: round('#8b8987', '<path d="M7.500 10h9M7.500 14.300h9" stroke="#fff" stroke-width="2.400"/>')
};
const TAG = { ok: ['#81b64c', round('#81b64c', CLS.good[2])], bad: ['#fa412d', round('#fa412d', CLS.miss[2])] };
const REVIEW_ICON = `<svg viewBox="0 0 24 24"><path d="M16 16l5.500 5.500" stroke="#8b8987" stroke-width="3.200" stroke-linecap="round"/><circle cx="11" cy="11" r="9.800" fill="#dfe8d2"/><circle cx="11" cy="11" r="7.900" fill="#81b64c"/><path d="M11 5.700l1.600 3.500 3.800.4-2.800 2.600.8 3.700L11 14l-3.400 1.900.8-3.700L5.600 9.600l3.800-.4z" fill="#fff"/></svg>`;
// The coach picture is stored inside this file, so there is no extra image to upload.
const COACH = '<img class="face" alt="Coach" src="data:image/jpeg;base64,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">';
// Opponents for Play vs PC. Change a name, rating or style here. Rating 0 means full strength. Styles are listed in section 15.
const PLAYERS = [
  { name: 'Jack', style: 'open', rating: 1700, photo: 'data:image/jpeg;base64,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' },
  { name: 'Fred', style: 'solid', rating: 1800, photo: 'data:image/jpeg;base64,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' },
  { name: 'Farah', style: 'sharp', rating: 1900, photo: 'data:image/jpeg;base64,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' },
  { name: 'Shams', style: 'balanced', rating: 1950, photo: 'data:image/jpeg;base64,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' },
  { name: 'Mathieu', style: 'closed', rating: 2000, photo: 'data:image/jpeg;base64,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' },
  { name: 'Alexandra', style: 'active', rating: 2050, photo: 'data:image/jpeg;base64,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' },
  { name: 'Vlad', style: 'fortress', rating: 2100, photo: 'data:image/jpeg;base64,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' },
  { name: 'Polgar', style: 'attack', rating: 2200, photo: 'data:image/jpeg;base64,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' },
  { name: 'Tall', style: 'sacrifice', rating: 2400, photo: 'data:image/jpeg;base64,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' },
  { name: 'Chess Master', style: 'master', rating: 0, photo: 'data:image/jpeg;base64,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' }
];
const noPhoto = c => `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="${c === 'w' ? '#e3e2e0' : '#c9c8c5'}"/><g transform="translate(14 16) scale(.72)">${SHAPE.p.map(g => paths(g.parts, `fill="${c === 'w' ? '#a5a4a1' : '#6b6966'}"`)).join('')}</g></svg>`;

/* ============================================================
   3. Sounds (made in the browser, no audio files)
   ============================================================ */
let audio;
function knock(freq, len, vol, at = 0) {
  const t = audio.currentTime + at, n = Math.floor(audio.sampleRate * len), buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 9) * .8 + Math.sin(i / audio.sampleRate * freq * 6.283) * Math.pow(1 - i / n, 5);
  const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq * 6; g.gain.value = vol;
  src.connect(f).connect(g).connect(audio.destination); src.start(t);
}
function playSound(node, end) {
  if (!settings.sound || !navigator.userActivation?.hasBeenActive) return;
  try {
    audio ||= new AudioContext();
    if (end) { knock(330, .25, .3); knock(440, .3, .3, .13); }
    else if (/[+#]/.test(node.san)) { knock(520, .1, .45); knock(700, .09, .3, .05); }
    else if (node.captured) { knock(300, .09, .6); knock(460, .06, .5, .035); }
    else if (node.flags?.match(/[kq]/)) { knock(240, .09, .5); knock(260, .09, .5, .1); }
    else knock(250, .09, .55);
  } catch { /* sound is optional */ }
}

/* ============================================================
   4. Opening book
   ============================================================ */
const epd = fen => fen.split(' ').slice(0, 4).join(' ');
const book = new Map();   // position -> { name, next: [moves] }
const bookReady = (async () => {
  const parts = await Promise.all([...'abcde'].map(x => fetch(`https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/${x}.tsv`).then(r => r.ok ? r.text() : Promise.reject(new Error('book')))));
  const root = { kids: new Map() };
  for (const row of parts.join('\n').split('\n')) {
    const [eco, name, pgn] = row.split('\t');
    if (!pgn || eco === 'eco') continue;
    let n = root;
    for (const san of pgn.trim().split(/\s+/)) {
      if (/^\d+\./.test(san)) continue;
      if (!n.kids.has(san)) n.kids.set(san, { kids: new Map() });
      n = n.kids.get(san);
    }
    n.name = name; n.eco = eco;
  }
  const c = new Chess();
  let t = performance.now();
  const walk = async (n, name) => {
    const key = epd(c.fen()), old = book.get(key) || { name: '', next: [] };
    old.name = n.name || old.name || name; old.eco = n.eco || old.eco;
    for (const san of n.kids.keys()) if (!old.next.includes(san)) old.next.push(san);
    book.set(key, old);
    for (const [san, k] of n.kids) {
      // Hand control back often so the page stays smooth while the book loads.
      if (performance.now() - t > 14) { await new Promise(r => setTimeout(r)); t = performance.now(); }
      c.move(san); await walk(k, n.name || name); c.undo();
    }
  };
  await walk(root, '');
  book.get(epd(START)).name = '';
})().catch(() => { /* no connection: the review works without book moves */ });

function openingName(node) {
  for (let n = node; n; n = n.parent) { const b = book.get(epd(n.fen)); if (b?.name) return b.name; }
  return '';
}

/* ============================================================
   5. Engine
   ============================================================ */
const winOf = cp => 100 / (1 + Math.exp(-0.00368208 * cp));
class Engine {
  constructor() { this.tail = Promise.resolve(); this.boot(); }
  boot() {
    this.ready = new Promise((resolve, reject) => {
      const w = this.w = new Worker('stockfish-19-lite-single.js');
      const timer = setTimeout(() => reject(new Error('The engine did not start. Check that both engine files are uploaded.')), 30000);
      w.onerror = () => { clearTimeout(timer); reject(new Error('The engine file could not be loaded.')); this.fail?.(new Error('The engine stopped. Please try again.')); };
      w.onmessage = e => {
        const s = String(e.data);
        if (s === 'uciok') { w.postMessage('setoption name Hash value 32'); w.postMessage('isready'); }
        else if (s === 'readyok') { clearTimeout(timer); resolve(); }
        else this.hear?.(s);
      };
      w.postMessage('uci');
    });
    this.ready.catch(() => {});
  }
  // Runs one search. Searches on the same engine wait for each other.
  run(fen, opt) { const p = this.tail.then(() => this.search(fen, opt)); this.tail = p.catch(() => {}); return p; }
  async search(fen, { depth, multi, onInfo, token, moves, time }) {
    const done = terminal(fen);
    if (done) { onInfo?.(done); return done; }
    await this.ready;
    if (token?.stop) return null;
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1, lines = [];
    let at = 0, last = 0;
    return new Promise((resolve, reject) => {
      const pack = () => ({ depth: at, lines: lines.filter(Boolean).slice() });
      const finish = v => { this.hear = this.fail = this.cancel = null; clearTimeout(this.kill); resolve(v); };
      this.fail = reject;
      this.cancel = () => {
        this.w.postMessage('stop');
        // If the engine does not answer, replace it with a fresh one.
        this.kill = setTimeout(() => { this.w.terminate(); this.boot(); finish(null); }, 700);
      };
      this.hear = s => {
        if (s.startsWith('bestmove')) return finish(token?.stop ? null : pack());
        const m = s.match(/^info depth (\d+) .*?multipv (\d+) .*?score (cp|mate) (-?\d+)(.*?) pv (.+)$/);
        if (!m || /bound/.test(m[5])) return;
        const v = sign * m[4], mate = m[3] === 'mate';
        lines[m[2] - 1] = { [mate ? 'mate' : 'cp']: v, win: mate ? (v > 0 ? 100 : 0) : winOf(v), pv: m[6].trim().split(' ') };
        at = +m[1];
        if (onInfo && !token?.stop && performance.now() - last > 120) { last = performance.now(); onInfo(pack()); }
      };
      this.w.postMessage('setoption name MultiPV value ' + multi);
      // With the moves of the game the engine also knows about repeated positions.
      this.w.postMessage(moves ? 'position startpos' + (moves.length ? ' moves ' + moves.join(' ') : '') : 'position fen ' + fen);
      this.w.postMessage(time ? 'go movetime ' + time : 'go depth ' + depth);
    }).then(v => { if (v && !token?.stop) onInfo?.(v); return v; });
  }
}
function terminal(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) { const w = c.turn() === 'w' ? 0 : 100; return { depth: 99, over: 'mate', lines: [{ mate: 0, win: w, pv: [] }] }; }
  if (c.isStalemate() || c.isInsufficientMaterial()) return { depth: 99, over: 'draw', lines: [{ cp: 0, win: 50, pv: [] }] };
  return null;
}
const pool = [];
const poolSize = clamp(Math.floor((navigator.hardwareConcurrency || 4) / 2), 1, 4);
const getEngine = i => pool[i] ||= new Engine();

/* ============================================================
   6. Game model
   ============================================================ */
let nextId = 1, byId = new Map();
let game, main, line, idx, view = 'analysis', tab = 'games', flipped = false, peek = null, folded = false;
let explain = false, liveOn = true, playing = null, selected = null, drawn = [], runToken = null, liveToken = null, openLine = -1, hintSq = null;

function mkNode(parent, mv) {
  const n = { id: nextId++, parent, kids: [], fen: mv.after };
  if (parent) { Object.assign(n, { san: mv.san, from: mv.from, to: mv.to, uci: mv.from + mv.to + (mv.promotion || ''), color: mv.color, piece: mv.piece, captured: mv.captured, promotion: mv.promotion, flags: mv.flags, no: +parent.fen.split(' ')[5], ply: parent.ply + 1 }); parent.kids.push(n); }
  else n.ply = 0;
  byId.set(n.id, n);
  return n;
}
function newGame(fen = START) {
  stopAll();
  byId = new Map(); peek = null; selected = null; drawn = []; hintSq = null;
  const root = mkNode(null, { after: fen });
  main = line = [root]; idx = 0;
  game = { h: {}, pgn: '', loaded: false, reviewed: false, people: {} };
}
const cur = () => line[idx];
const shown = () => peek || cur();
// The deepest evaluation we have for a position.
const evOf = n => n.live && (!n.ev || n.live.depth >= n.ev.depth) ? n.live : n.ev;

function pathTo(n) {
  const p = []; for (let x = n; x; x = x.parent) p.unshift(x);
  const at = p.length - 1;
  for (let x = n.kids[0]; x; x = x.kids[0]) p.push(x);
  return [p, at];
}
function go(n) {
  const old = shown();
  peek = null; selected = null; drawn = []; hintSq = null; closePromo();
  if (typeof n === 'number') idx = clamp(n, 0, line.length - 1); else [line, idx] = pathTo(n);
  const now = cur();
  if (now.parent === old) playSound(now, isEnd(now));
  else if (old !== now && old.parent === now) playSound(old);
  refresh();
}

function clockSecs(text) { const m = text?.match(/\[%clk (?:(\d+):)?(\d+):([\d.]+)\]/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : null; }

function loadPgn(pgn, evals) {
  const c = new Chess();
  c.loadPgn(pgn.trim());
  const moves = c.history({ verbose: true });
  if (!moves.length) throw new Error('empty');
  const notes = new Map(c.getComments().map(x => [x.fen, x.comment]));
  newGame(moves[0].before);
  Object.assign(game, { h: c.header(), pgn: pgn.trim(), loaded: true });
  for (const m of moves) { const n = mkNode(main.at(-1), m); n.clk = clockSecs(notes.get(m.after)); main.push(n); }
  const [base, inc] = (game.h.TimeControl || '').split('+').map(Number);
  game.base = base > 0 ? base : null;
  main.forEach((n, i) => {
    if (n.clk == null) return;
    const before = i > 2 ? main[i - 2].clk : game.base;
    if (before != null) n.spent = Math.max(0, before - n.clk + (inc || 0));
  });
  const me = settings.me.toLowerCase();
  game.me = me && me === (game.h.White || '').toLowerCase() ? 'w' : me && me === (game.h.Black || '').toLowerCase() ? 'b' : null;
  flipped = game.me === 'b';
  game.end = ending();
  loadPeople();
  if (evals?.length === main.length) { main.forEach((n, i) => n.ev = evals[i]); setView('summary'); bookReady.then(finishReview); }
  else startReview();
}

function ending() {
  const r = game.h.Result, t = (game.h.Termination || '').toLowerCase(), mate = new Chess(main.at(-1).fen).isCheckmate();
  const winner = r === '1-0' ? 'w' : r === '0-1' ? 'b' : mate ? main.at(-1).color : null;
  if (!winner && r !== '1/2-1/2') return null;
  return { winner, how: !winner ? 'draw' : mate ? 'mate' : /time|abandon/.test(t) ? 'time' : 'resign' };
}
const isEnd = n => (n === main.at(-1) && game.end) || (n.parent && /#$/.test(n.san) ? { winner: n.color, how: 'mate' } : null);

// Photo and flag from chess.com, and the photos of the computer opponents.
const EVENT = 'Play vs PC';
async function loadPeople() {
  const g = game, sides = [['w', 'White'], ['b', 'Black']], duelGame = g.h.Event === EVENT;
  if (duelGame) for (const [c, k] of sides) { const p = PLAYERS.find(p => p.name === g.h[k]); if (p) g.people[c] = { avatar: p.photo, full: !p.rating }; }
  if (!settings.photos || !(duelGame ? settings.me : /chess\.com/i.test((g.h.Site || '') + (g.h.Link || '')))) return;
  await Promise.all(sides.filter(([c]) => !g.people[c]).map(async ([c, k]) => {
    try {
      const r = await fetch('https://api.chess.com/pub/player/' + encodeURIComponent((g.h[k] || '').toLowerCase()));
      if (!r.ok) return;
      const p = await r.json();
      g.people[c] = { avatar: p.avatar, flag: /\/([A-Z]{2})$/.exec(p.country || '')?.[1]?.toLowerCase() };
    } catch { /* the page works without photos */ }
  }));
  if (g === game) { drawPlayers(); if (view === 'summary') drawPanel(); }
}

/* ============================================================
   7. Judging moves
   ============================================================ */
// Material the side to move can win by capturing on one square.
function see(c, sq) {
  const caps = c.moves({ verbose: true }).filter(m => m.to === sq && m.captured);
  if (!caps.length) return 0;
  caps.sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  const m = caps[0];
  c.move(m); const g = VALUE[m.captured] - see(c, sq); c.undo();
  return Math.max(0, g);
}
function hangs(fen, color) {
  let c, worst = { loss: 0 };
  try { c = new Chess(fen); } catch { return worst; }
  for (const row of c.board()) for (const p of row) if (p && p.color === color && p.type !== 'p' && p.type !== 'k') {
    const loss = see(c, p.square); if (loss > worst.loss) worst = { loss, type: p.type, sq: p.square };
  }
  return worst;
}
const side = (n, win) => n.color === 'w' ? win : 100 - win;

function classify(n) {
  const p = n.parent, b = p && evOf(p), a = evOf(n);
  if (!b?.lines.length || !a?.lines.length) return;
  const before = side(n, b.lines[0].win), after = side(n, a.lines[0].win);
  const best = n.uci === b.lines[0].pv[0];
  const loss = n.loss = best ? 0 : Math.max(0, before - after);
  const second = b.lines[1] ? side(n, b.lines[1].win) : null;
  const gap = second == null ? 0 : before - second;
  n.gap = gap; n.best = best;
  n.acc = best ? 100 : clamp(103.1668 * Math.exp(-0.04354 * loss) - 3.1669, 0, 100);

  if (n.theory || (book.has(epd(n.fen)) && (p.ply === 0 || p.cls === 'book'))) { n.acc = 100; return n.cls = 'book'; }
  const pl = p.loss ?? 0, retake = n.captured && p.captured && p.to === n.to;
  if (loss < 2 && after >= 45 && second != null && second < 97 && !retake) {
    const h = hangs(n.fen, n.color);
    if (h.loss - (n.captured ? VALUE[n.captured] : 0) >= 2) { n.gift = h; return n.cls = 'brilliant'; }
  }
  // Simply moving an attacked piece away is not special, unless it punishes an error.
  const dodge = pl < 10 && !n.captured && n.piece !== 'p' && hangs(p.fen.replace(/ [wb] (\S+) \S+/, (_, c) => ` ${n.color === 'w' ? 'b' : 'w'} ${c} -`), n.color).sq === n.from;
  if (best && gap >= (pl >= 5 ? 6 : 10) && !retake && !dodge && after >= 30) return n.cls = 'great';
  if (best) return n.cls = 'best';
  if (loss >= 5 && pl >= 10 && after >= 40) return n.cls = 'miss';
  if (b.lines[0].mate && before === 100 && !(a.lines[0].mate) && after < 92) return n.cls = 'miss';
  if (loss < 5 && a.lines[1] && after >= 45) {
    // Sound move after which only one quiet reply holds.
    const only = Math.abs(a.lines[0].win - a.lines[1].win) >= 15, reply = a.lines[0].pv[0];
    const c = new Chess(n.fen);
    if (only && !c.inCheck() && !c.get(reply.slice(2, 4))) return n.cls = 'tricky';
  }
  return n.cls = loss < 2 ? 'excellent' : loss < 5 ? 'good' : loss < 10 ? 'inaccuracy' : loss < 20 ? 'mistake' : 'blunder';
}

const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
// Game accuracy: average of a volatility-weighted mean and a harmonic mean.
function accuracy(color) {
  const win = main.map(n => n.ev.lines[0].win), size = clamp(Math.round(win.length / 10), 2, 8);
  let sw = 0, s = 0, hs = 0, k = 0;
  main.forEach((n, i) => {
    if (n.color !== color) return;
    const part = win.slice(Math.max(0, i - size), i + 1), m = mean(part);
    const w = clamp(Math.sqrt(mean(part.map(x => (x - m) ** 2))), .5, 12);
    sw += w; s += w * n.acc; hs += 1 / Math.max(1, n.acc); k++;
  });
  return k ? (s / sw + k / hs) / 2 : null;
}
function phaseOf(n) {
  const big = (n.fen.split(' ')[0].match(/[nbrq]/gi) || []).length;
  return big <= 6 ? 'endgame' : n.cls === 'book' || n.no <= 10 ? 'opening' : 'middlegame';
}
function grade(v) { return v == null ? null : v >= 93 ? 'best' : v >= 86 ? 'excellent' : v >= 76 ? 'good' : v >= 64 ? 'inaccuracy' : v >= 50 ? 'mistake' : 'blunder'; }

// A later position sometimes shows what the engine overlooked one move earlier, such as a mate.
// Walk backwards and correct the earlier evaluation with what the game itself revealed.
function correct() {
  for (let i = main.length - 1; i > 0; i--) {
    const n = main[i], a = n.ev.lines[0], L = n.parent.ev.lines, s = n.color === 'w' ? 1 : -1;
    const k = L.findIndex(l => l.pv[0] === n.uci), mine = side(n, a.win);
    const off = k < 0 ? mine - side(n, L[0].win) > 2 : Math.abs(side(n, L[k].win) - mine) > 8;
    if (!off) continue;
    const line = { win: a.win, pv: [n.uci, ...a.pv].slice(0, 10) };
    if (a.mate != null) line.mate = a.mate === 0 ? s : a.mate + (a.mate * s > 0 ? s : 0); else line.cp = a.cp;
    if (k >= 0) L.splice(k, 1);
    L.push(line); L.sort((x, y) => side(n, y.win) - side(n, x.win));
  }
}

function finishReview() {
  correct();
  // Everything up to the last position known to theory counts as book, even after a transposition.
  const known = main.findLastIndex(n => book.has(epd(n.fen)));
  main.forEach((n, i) => { n.theory = i > 0 && i <= known; });
  main.forEach((n, i) => i && classify(n));
  game.stats = {};
  for (const c of 'wb') {
    const own = main.filter(n => n.color === c), acc = accuracy(c), avg = f => mean(own.filter(f).map(n => n.acc));
    const sharp = n => n.gap >= 10 || n.captured || /[+#]/.test(n.san);
    const timed = own.filter(n => n.clk != null), low = game.base ? game.base * .1 : 30;
    game.stats[c] = {
      acc, count: Object.fromEntries(Object.keys(CLS).map(k => [k, own.filter(n => n.cls === k).length])),
      rating: acc == null ? null : clamp(Math.round((40 * acc - 1150) / 50) * 50, 100, 3200),
      Opening: avg(n => phaseOf(n) === 'opening'), Middlegame: avg(n => phaseOf(n) === 'middlegame'), Endgame: avg(n => phaseOf(n) === 'endgame'),
      Tactics: avg(n => n.cls !== 'book' && sharp(n)), Strategy: avg(n => n.cls !== 'book' && !sharp(n)),
      // Time: share of moves played without time pressure, minus errors made in a hurry.
      Time: timed.length ? clamp(100 * (1 - timed.filter(n => n.clk < low).length / timed.length * .6) - timed.filter(n => n.spent < 3 && n.loss >= 10).length * 7, 0, 100) : null,
      spent: mean(own.filter(n => n.spent != null).map(n => n.spent)), loss: mean(own.map(n => n.loss || 0))
    };
  }
  game.reviewed = true; game.verdict = verdict();
  drawPanel(); refresh();
}
function verdict() {
  const e = game.end;
  if (!e) return 'Your review is ready.';
  const sub = c => game.me === c ? 'You' : c === 'w' ? 'White' : 'Black';
  if (!e.winner) return game.me ? 'You drew this game.' : 'The game ended in a draw.';
  const big = main.filter(n => n.color && n.color !== e.winner && n.loss >= 10).sort((a, b) => b.loss - a.loss)[0];
  const who = game.me && game.me !== e.winner ? 'You lost' : sub(e.winner) + ' won';
  if (!big) return who + (e.how === 'time' ? ' on time.' : ' by steady play.');
  const ph = phaseOf(big), quiet = big.gap < 10 && !big.captured;
  return `${who} ${who === 'You lost' ? 'because of' : 'thanks to'} ${/^[aeiou]/.test(ph) ? 'an' : 'a'} ${ph} ${quiet ? 'mistake' : 'tactic'}.`;
}

/* ---- Words for the coach ---- */
function sanOf(fen, uci) { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; } }
function swing(fen, pv, color) {
  const c = new Chess(fen); let net = 0, first;
  for (const u of pv.slice(0, 6)) {
    let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    first ||= m;
    if (m.captured) net += (m.color === color ? 1 : -1) * VALUE[m.captured];
    if (m.promotion) net += (m.color === color ? 1 : -1) * (VALUE[m.promotion] - 1);
  }
  return { net, first };
}
const worth = v => v >= 9 ? 'a queen' : v >= 5 ? 'a rook' : v >= 3 ? 'a piece' : v >= 2 ? 'material' : 'a pawn';
function describe(n) {
  if (!n.parent) return 'Start position. Press Next to walk through the game.';
  const p = n.parent, b = evOf(p), a = evOf(n), best = b && sanOf(p.fen, b.lines[0].pv[0] || '');
  const them = n.color === 'w' ? 'Black' : 'White', tail = best && !n.best ? ` Best was ${best.san}.` : '';
  switch (n.cls) {
    case 'book': return `${openingName(n) || 'Opening theory'}. A known opening move.`;
    case 'brilliant': return `A sound sacrifice: the ${NAME[n.gift?.type] || 'piece'} on ${n.gift?.sq || n.to} can be taken, but it works.`;
    case 'great': return 'The only move that keeps the position. Everything else was clearly worse.';
    case 'best': return n.captured ? `The strongest move, taking the ${NAME[n.captured]}.` : 'The strongest move in this position.';
    case 'tricky': return `Sets a problem: ${them} has only one good reply.` + tail;
    case 'excellent': return 'Almost as strong as the top choice.' + tail;
    case 'good': return 'A solid move, but there was something a little better.' + tail;
  }
  if (!a || !b) return 'Still calculating...';
  const am = a.lines[0].mate, bm = b.lines[0].mate, mine = n.color === 'w' ? 1 : -1;
  if (am && am * mine < 0) return `This allows checkmate in ${Math.abs(am)}.` + tail;
  if (bm && bm * mine > 0) return `This misses checkmate in ${Math.abs(bm)}.` + tail;
  const lost = swing(n.fen, a.lines[0].pv, n.color === 'w' ? 'b' : 'w'), missed = swing(p.fen, b.lines[0].pv, n.color);
  if (lost.net - (n.captured ? VALUE[n.captured] : 0) >= 1) return `${them} can win ${worth(lost.net - (n.captured ? VALUE[n.captured] : 0))}, starting with ${lost.first.san}.` + tail;
  if (missed.net >= 1 && missed.net > (n.captured ? VALUE[n.captured] : 0)) return `This misses a chance to win ${worth(missed.net)}.` + tail;
  return `This gives ${them} a better position.` + tail;
}
// A more valuable or loose piece that the last move attacks.
function threat(n) {
  try {
    const f = n.fen.split(' '); f[1] = n.color; f[3] = '-';
    const c = new Chess(f.join(' '));
    const own = VALUE[n.promotion || n.piece];
    return c.moves({ square: n.to, verbose: true }).filter(m => m.captured && (VALUE[m.captured] > own || see(c, m.to) > 0)).sort((x, y) => VALUE[y.captured] - VALUE[x.captured])[0];
  } catch { return null; }
}

/* ============================================================
   8. Running the review and the live engine
   ============================================================ */
function stopAll() {
  if (runToken) runToken.stop = true; if (liveToken) liveToken.stop = true;
  runToken = liveToken = null; pool.forEach(e => e.cancel?.());
  clearInterval(playing); playing = null;
}
async function startReview() {
  stopAll();
  const token = runToken = { stop: false }, nodes = main, depth = +settings.depth;
  game.reviewed = false; game.error = ''; game.done = 0; game.total = nodes.length;
  nodes.forEach(n => { n.ev = n.cls = undefined; });
  line = main; idx = 0;
  setView('summary');
  let at = 0;
  const worker = async e => {
    while (at < nodes.length && !token.stop) {
      const n = nodes[at++], ev = await e.run(n.fen, { depth, multi: 2, token });
      if (token.stop) return;
      ev.lines.forEach(l => l.pv = l.pv.slice(0, 10));
      n.ev = ev; game.done++; progress();
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(poolSize, nodes.length) }, (_, i) => worker(getEngine(i))));
    if (token.stop) return;
    await Promise.race([bookReady, new Promise(r => setTimeout(r, 8000))]);
    if (token.stop) return;
    runToken = null; finishReview();
  } catch (err) {
    if (token.stop) return;
    token.stop = true; pool.splice(0).forEach(e => e.w.terminate());
    game.error = err.message; drawPanel();
  }
}
function progress() {
  const pc = Math.round(game.done / game.total * 100), b = document.querySelector('.prog');
  if (!b) return;
  b.style.width = pc + '%'; b.nextElementSibling.textContent = `Analysing ${pc}%`;
  const g = document.querySelector('.graph'); if (g) drawGraph(g);
}
function live() {
  if (liveToken) { liveToken.stop = true; pool[0]?.cancel?.(); }
  liveToken = null;
  if (view !== 'analysis' || tab !== 'analysis' || !liveOn || runToken) return;
  const n = cur(), token = liveToken = { stop: false };
  openLine = -1;
  const want = { depth: settings.liveDepth, multi: +settings.lines };
  if (n.live?.depth >= want.depth && n.live.lines.length >= Math.min(want.multi, n.live.width || 9)) return;
  const e = getEngine(0);
  const search = async () => {
    // The move label needs the position before it as well.
    if (n.parent && !evOf(n.parent)) { const ev = await e.run(n.parent.fen, { depth: 14, multi: 2, token }); if (ev) n.parent.ev = ev; }
    if (token.stop) return;
    await e.run(n.fen, {
      ...want, token, onInfo: ev => {
        ev.width = ev.lines.length; n.live = ev;
        if (!n.ev && ev.depth >= 10 || !n.cls) { const was = n.cls; classify(n); if (was !== n.cls) { drawMarks(); drawMoves(); } }
        if (n === cur()) { drawEngine(); drawBar(); if (settings.nextArrow) drawArrows(); }
      }
    });
  };
  search().catch(err => { if (!token.stop) { pool.shift()?.w.terminate(); const x = $('lines'); if (x) x.innerHTML = `<p class="hint err">${esc(err.message)}</p>`; } });
}

/* ============================================================
   9. Drawing the board
   ============================================================ */
const xy = sq => { const x = FILES.indexOf(sq[0]), y = 8 - sq[1]; return flipped ? [7 - x, 7 - y] : [x, y]; };
const place = (el, sq) => { const [x, y] = xy(sq); el.style.left = x * 12.5 + '%'; el.style.top = y * 12.5 + '%'; return el; };
let onBoard = [];   // { el, key, sq }

function drawPieces(move) {
  const want = [];
  for (const row of new Chess(shown().fen).board()) for (const p of row) if (p) want.push({ key: p.color + p.type, sq: p.square });
  const left = [...onBoard], next = [];
  const take = (w, test) => { const i = left.findIndex(test); if (i < 0) return false; const [o] = left.splice(i, 1); set(o, w); return true; };
  const set = (o, w) => { if (o.key !== w.key) { o.key = w.key; o.el.firstChild.src = PIECE[w.key]; } o.sq = w.sq; next.push(o); w.ok = true; };
  // Keep pieces that stay, slide the ones that moved, then add or remove the rest.
  for (const w of want) take(w, o => o.key === w.key && o.sq === w.sq);
  for (const m of [move, shown()]) if (m?.from) {
    for (const [a, b] of [[m.from, m.to], [m.to, m.from]]) { const w = want.find(w => !w.ok && w.sq === b && w.key[0] === m.color); if (w) take(w, o => o.sq === a && o.key[0] === m.color); }
  }
  for (const w of want) if (!w.ok) {
    let bi = -1, bd = 99;
    left.forEach((o, i) => { if (o.key === w.key) { const d = Math.abs(o.sq.charCodeAt(0) - w.sq.charCodeAt(0)) + Math.abs(o.sq[1] - w.sq[1]); if (d < bd) { bd = d; bi = i; } } });
    if (bi >= 0) take(w, o => o === left[bi]);
  }
  for (const w of want) if (!w.ok) {
    const el = document.createElement('div'); el.className = 'pc'; el.innerHTML = `<img alt="" draggable="false" src="${PIECE[w.key]}">`;
    const [x, y] = xy(w.sq); el.style.transform = `translate(${x * 100}%,${y * 100}%)`;
    $('pieces').append(el); next.push({ el, key: w.key, sq: w.sq });
  }
  for (const o of left) { o.el.style.opacity = 0; o.el.style.zIndex = 0; setTimeout(() => o.el.remove(), settings.speed * .7); }
  for (const o of next) { const [x, y] = xy(o.sq); const t = `translate(${x * 100}%,${y * 100}%)`; o.el.style.zIndex = o.el.style.transform === t ? 1 : 3; o.el.style.transform = t; }
  onBoard = next;
}

function drawCoords() {
  let h = '';
  for (let i = 0; i < 8; i++) {
    const r = flipped ? i + 1 : 8 - i, f = FILES[flipped ? 7 - i : i];
    h += `<span class="${i % 2 ? 'l' : 'd'}" style="left:.7%;top:${i * 12.5 + 1}%">${r}</span><span class="${i % 2 ? 'd' : 'l'}" style="right:${(7 - i) * 12.5 + .8}%;bottom:.9%">${f}</span>`;
  }
  $('coords').innerHTML = h;
}

const showClass = () => view !== 'summary' && view !== 'puzzle' && view !== 'play' && !(tab === 'games' && view === 'analysis');
let badgeKey = '';
function drawMarks() {
  const n = shown(), m = $('marks'), end = !peek && isEnd(n), list = [];
  m.innerHTML = '';
  const mark = (sq, color, op) => { const d = place(document.createElement('div'), sq); d.className = 'mark'; d.style.background = color; if (op) d.style.opacity = op; m.append(d); };
  const cls = showClass() && !end && n.cls;
  if (n.from) { const c = n.tag ? TAG[n.tag][0] : cls ? CLS[cls][1] : '#ffff33'; mark(n.from, c); mark(n.to, c); }
  if (n.tag && !end) list.push([n.to, TAG[n.tag][1]]); else if (cls) list.push([n.to, clsIcon(cls)]);
  if (hintSq) mark(hintSq, '#81b64c', .75);
  if (end) {
    const k = c => { for (const o of onBoard) if (o.key === c + 'k') return o.sq; };
    if (end.winner) { const l = end.winner === 'w' ? 'b' : 'w'; list.push([k(end.winner), END.win], [k(l), END[end.how]]); }
    else list.push([k('w'), END.draw], [k('b'), END.draw]);
  }
  for (const d of drawn) if (d.from === d.to) mark(d.from, '#eb6150', .8);
  if (selected) {
    mark(selected, '#ffff33');
    for (const t of new Chess(n.fen).moves({ square: selected, verbose: true })) { const d = place(document.createElement('div'), t.to); d.className = 'dot' + (t.captured ? ' cap' : ''); m.append(d); }
  }
  const key = JSON.stringify([n.id, cls, n.tag, !!end, flipped, n.uci]);
  if (key === badgeKey) return;
  badgeKey = key; $('badges').innerHTML = '';
  for (const [sq, svg] of list) if (sq) {
    const [x, y] = xy(sq), b = document.createElement('div');
    b.className = 'badge'; b.innerHTML = svg;
    b.style.left = clamp((x + .94) * 12.5, 0, 97.7) + '%'; b.style.top = clamp((y + .06) * 12.5, 2.3, 100) + '%';
    $('badges').append(b);
  }
}

// Straight arrows, and L-shaped ones for knights.
function arrow(from, to, color, op = .75) {
  const [ax, ay] = xy(from), [bx, by] = xy(to), a = [ax + .5, ay + .5], b = [bx + .5, by + .5], dx = b[0] - a[0], dy = b[1] - a[1];
  const pts = [a]; if (Math.abs(dx * dy) === 2) pts.push(Math.abs(dx) > Math.abs(dy) ? [b[0], a[1]] : [a[0], b[1]]);
  pts.push(b);
  const unit = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const u = unit(pts[0], pts[1]), v = unit(pts.at(-2), b), h = .36, w = .26;
  pts[0] = [a[0] + u[0] * .36, a[1] + u[1] * .36];
  const neck = [b[0] - v[0] * h, b[1] - v[1] * h]; pts[pts.length - 1] = neck;
  return `<g opacity="${op}"><path d="M${pts.map(p => p.join(' ')).join('L')}" fill="none" stroke="${color}" stroke-width=".22"/><path d="M${b.join(' ')}L${neck[0] - v[1] * w} ${neck[1] + v[0] * w}L${neck[0] + v[1] * w} ${neck[1] - v[0] * w}z" fill="${color}"/></g>`;
}
const altMove = n => n.parent && n.cls && !['book', 'best', 'great', 'brilliant'].includes(n.cls) && evOf(n.parent)?.lines[0].pv[0];
function drawArrows() {
  const n = shown(); let h = '';
  if (settings.arrows && !peek) {
    if (view === 'review' && !isEnd(n)) {
      const alt = altMove(n);
      if (alt) h += arrow(alt.slice(0, 2), alt.slice(2, 4), '#9fcf3f', .7);
      else if (n.cls) { const t = threat(n); if (t) h += arrow(t.from, t.to, '#f0a01e', .85); }
    }
    if (view === 'analysis' && tab === 'analysis' && settings.nextArrow) { const u = evOf(n)?.lines[0]?.pv[0]; if (u) h += arrow(u.slice(0, 2), u.slice(2, 4), '#9fcf3f', .7); }
  }
  for (const d of drawn) if (d.from !== d.to) h += arrow(d.from, d.to, '#ffaa00', .8);
  $('arrows').innerHTML = h;
}

const sayEval = l => !l ? '' : l.mate != null ? (l.mate ? (l.mate < 0 ? '-' : '') + 'M' + Math.abs(l.mate) : l.win ? '1-0' : '0-1') : (l.cp >= 0 ? '+' : '-') + (Math.abs(l.cp) / 100 >= 10 ? (Math.abs(l.cp) / 100).toFixed(1) : (Math.abs(l.cp) / 100).toFixed(2));
const chip = l => l ? `<span class="chip${l.win < 50 ? ' neg' : ''}">${sayEval(l)}</span>` : '';
let barVal = 50, barTxt = '0.0', barWhite = true;
function drawBar() {
  const l = evOf(shown())?.lines[0];
  if (l) {
    barVal = l.mate != null ? l.win : clamp(l.win, 4, 96); barWhite = l.win >= 50;
    barTxt = l.mate != null ? (l.mate ? 'M' + Math.abs(l.mate) : l.win ? '1-0' : '0-1') : (Math.abs(l.cp) / 100).toFixed(1);
  } else if (!shown().parent) { barVal = 50; barTxt = '0.0'; barWhite = true; }
  $('bar').className = flipped ? 'flipped' : '';
  $('fill').style.transform = `translateY(${(flipped ? -1 : 1) * (100 - barVal)}%)`;
  $('barText').textContent = barTxt;
  $('barText').className = (barWhite !== flipped ? 'low ' : 'high ') + (barWhite ? 'w' : 'b');
}

/* ---- Player strips ---- */
const hms = s => { if (s == null) return ''; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s % 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const photo = c => { const a = game.people[c]?.avatar; return a && /^(https:\/\/|data:image\/)/.test(a) ? `<img src="${esc(a)}" alt="">` : noPhoto(c); };
const nameOf = c => game.h[c === 'w' ? 'White' : 'Black'] || (c === 'w' ? 'White' : 'Black');
function drawPlayers() {
  const n = shown(), turn = n.fen.split(' ')[1], have = {};
  for (const ch of n.fen.split(' ')[0].replace(/[^a-z]/gi, '')) have[ch] = (have[ch] || 0) + 1;
  const mat = c => [...'pnbrq'].reduce((s, t) => s + VALUE[t] * (have[c === 'w' ? t.toUpperCase() : t] || 0), 0);
  for (const [id, c] of [['top', flipped ? 'w' : 'b'], ['bottom', flipped ? 'b' : 'w']]) {
    const o = c === 'w' ? 'b' : 'w', lost = {};
    for (let x = n; x.parent; x = x.parent) if (x.color === c && x.captured) lost[x.captured] = (lost[x.captured] || 0) + 1;
    const pieces = [...'pbnrq'].filter(t => lost[t]).map(t => `<span>${takenSvg(o, t).repeat(lost[t])}</span>`).join('');
    const diff = mat(c) - mat(o), elo = game.h[c === 'w' ? 'WhiteElo' : 'BlackElo'], flag = game.people[c]?.flag;
    let clk = null;
    for (let x = n; x; x = x.parent) if (x.color === c && x.clk != null) { clk = x.clk; break; }
    if (clk == null && main.some(x => x.clk != null)) clk = game.base ?? main.find(x => x.color === c)?.clk;
    $(id).innerHTML = `<div class="avatar">${photo(c)}</div><div class="who"><div class="name"><b>${esc(nameOf(c))}</b>${elo && elo !== '?' ? `<i>(${esc(elo)})</i>` : game.people[c]?.full ? '<i>(full strength)</i>' : ''}${flag ? `<img src="https://flagcdn.com/w40/${flag}.png" alt="${flag.toUpperCase()}" onerror="this.remove()">` : ''}${game.end?.winner === c ? ICON.crown : ''}</div><div class="taken">${pieces}${diff > 0 ? '+' + diff : ''}</div></div>${clk == null ? '' : `<div class="clock ${c}${turn === c ? ' on' : ''}">${turn === c ? ICON.clock : ''}<span>${hms(clk)}</span></div>`}`;
  }
}

let lastShown;
function refresh() {
  const n = shown(), prev = lastShown; lastShown = n;
  if (pop) { if (n !== pop.node) closePop(); else drawPop(); }
  drawCoords();
  drawPieces(prev && prev.parent === n ? prev : n); drawMarks(); drawArrows(); drawBar(); drawPlayers();
  $('board').classList.toggle('can', ['analysis', 'puzzle', 'play'].includes(view));
  document.body.classList.toggle('play', view === 'play');
  document.body.classList.toggle('puzzle', view === 'puzzle');
  if (view === 'review') drawReview();
  if (view === 'play') drawMoves();
  if (view === 'analysis' && tab === 'analysis') { drawEngine(); drawMoves(); live(); }
  if (view === 'analysis' && tab === 'explore') drawExplore();
}
function flip() { flipped = !flipped; $('pieces').innerHTML = ''; onBoard = []; drawCoords(); refresh(); }

/* ============================================================
   10. The side panel
   ============================================================ */
function setView(v, t) {
  showPage(v === 'puzzle' ? 'puzzles' : v === 'play' ? 'play' : 'board');
  clearInterval(playing); playing = null; peek = null; selected = null; hintSq = null;
  view = v; if (t) tab = t;
  if (v === 'summary') { line = main; idx = 0; }
  drawPanel(); refresh(); if (view !== 'analysis') live();
}
const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
const head1 = (l, icon, title, r, mid) => `<div class="bar1${mid ? ' mid' : ''}">${l}<h1>${icon}${title}</h1>${r}</div>`;
const isSaved = () => store.get('games', []).some(g => g.pgn === game.pgn && game.pgn);

function drawPanel() {
  const H = $('head'), B = $('body'), F = $('foot'); F.className = '';
  const heart = `<button id="love" class="${isSaved() ? 'loved' : ''}" title="Keep this game" aria-label="Keep this game">${ICON.heart}</button>`;
  if (view === 'puzzle') return drawPuzzle();
  if (view === 'play') return drawDuel();
  const scan = `<button id="toAna" title="Open analysis board" aria-label="Open analysis board">${ICON.scan}</button>`;
  if (view === 'analysis') {
    H.innerHTML = head1('', ICON.scan, 'Analysis', '', true) + `<div class="tabs">${[['analysis', 'scan', 'Analysis'], ['games', 'games', 'Games'], ['explore', 'compass', 'Explore']].map(([k, i, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${ICON[i]}${n}</button>`).join('')}</div>`;
    H.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setView('analysis', b.dataset.tab));
    if (tab === 'analysis') B.innerHTML = `<div class="ana"><div class="eng"><button class="switch" id="sw" role="switch" aria-checked="${liveOn}" aria-label="Engine"></button>Analysis<button id="engMenu" aria-label="Engine options">${ICON.dots}</button><span class="d" id="depthTxt"></span><button id="engSet" aria-label="Engine settings">${ICON.gear}</button></div><div class="said" id="said"></div><div class="lines" id="lines"></div><div class="opening"><span id="opName"></span>${ICON.book}</div><div class="moves" id="moves"></div></div>`;
    else if (tab === 'games') drawGames(B); else B.innerHTML = '<div class="pane" id="explore"></div>';
    F.innerHTML = navHtml(false) + `<div class="links"><button id="bNew">${ICON.scan}New</button><button id="bSave">${ICON.save}Save</button><button id="bRev">${ICON.starc}Review</button><button id="bMore" aria-label="More">${ICON.dots}</button></div>`;
    on('sw', () => { liveOn = !liveOn; $('sw').setAttribute('aria-checked', liveOn); drawEngine(); live(); });
    on('engSet', openSettings);
    on('engMenu', e => menu(e, [[settings.nextArrow ? 'Hide best move arrow' : 'Show best move arrow', () => { settings.nextArrow = !settings.nextArrow; applySettings(); drawArrows(); }], ...[1, 2, 3, 5].map(k => [`${k} line${k > 1 ? 's' : ''}`, () => { settings.lines = k; applySettings(); cur().live = null; refresh(); }])]));
    on('bNew', () => { newGame(); flipped = false; setView('analysis', 'games'); });
    on('bSave', () => save(true));
    on('bRev', () => { if (game.reviewed || runToken) setView('summary'); else if (main.length > 1) startReview(); else { setView('analysis', 'games'); toast('Load a game first'); } });
    on('bMore', shareMenu);
  } else if (view === 'summary') {
    H.innerHTML = head1(heart, REVIEW_ICON, 'Game Review', scan, true);
    drawSummary(B); F.className = 'pad';
    F.innerHTML = game.reviewed ? `<button class="gray text" id="again">New Game</button><button class="green big" id="start"><span>Start Review</span></button>`
      : game.error ? '<button class="green big" id="retry"><span>Try again</span></button>'
      : `<button class="green big" disabled><div class="prog"></div><span>Analysing...</span></button>`;
    if (!game.reviewed && !game.error) progress();
    on('again', () => { newGame(); flipped = false; setView('analysis', 'games'); });
    on('retry', startReview);
    on('start', () => { setView('review'); go(1); });
  } else {
    H.innerHTML = head1(`<button id="bk" title="Back to summary" aria-label="Back to summary">${ICON.back}</button>${heart}`, REVIEW_ICON, 'Game Review', scan);
    B.innerHTML = `<div class="review"><div class="coach">${COACH}<div class="bubble" id="bubble"></div></div><div class="actions" id="actions" style="margin-bottom:6px"></div><div class="moves" id="moves"></div><div class="graph" id="graph"></div></div>`;
    F.innerHTML = navHtml(true) + `<div class="links"><button id="bShare">${ICON.share}Share</button></div>`;
    on('bk', () => setView('summary')); on('bShare', shareMenu);
    bindGraph($('graph'));
  }
  on('love', () => { if (isSaved()) { store.set('games', store.get('games', []).filter(g => g.pgn !== game.pgn)); toast('Removed from your games'); drawPanel(); if (view === 'review') drawReview(); } else save(); });
  on('toAna', () => { if (!runToken) setView('analysis', 'analysis'); else toast('The review is still running'); });
  on('nFirst', () => go(0)); on('nPrev', () => go(idx - 1)); on('nNext', () => go(idx + 1)); on('nLast', () => go(line.length - 1)); on('nPlay', autoplay);
}
const navHtml = p => `<div class="nav">${[['First', 'first'], ['Prev', 'prev'], ...(p ? [['Play', 'play']] : []), ['Next', 'next'], ['Last', 'last']].map(([k, i]) => `<button class="gray" id="n${k}" aria-label="${k}">${ICON[i]}</button>`).join('')}</div>`;

function autoplay() {
  if (playing) { clearInterval(playing); playing = null; }
  else {
    if (idx === line.length - 1) go(0);
    playing = setInterval(() => { if (idx >= line.length - 1) autoplay(); else go(idx + 1); }, 1100);
  }
  $('nPlay').innerHTML = playing ? ICON.pause : ICON.play;
}

/* ---- Summary ---- */
function drawSummary(B) {
  const s = game.stats, ok = game.reviewed;
  const row = (k, f) => `<div class="r cls${f ? ' fold' : ''}" style="color:${CLS[k][1]}"><span style="color:#fff">${CLS[k][0]}</span><span class="num" data-n="${s.w.count[k]}">${s.w.count[k]}</span>${clsIcon(k)}<span class="num" data-n="${s.b.count[k]}">${s.b.count[k]}</span></div>`;
  const stat = k => { const g = c => { const v = grade(s[c][k]); return v ? clsIcon(v) : '<span class="none">-</span>'; }; return `<div class="r cls"><span>${k}</span>${g('w')}<span></span>${g('b')}</div>`; };
  const hi = game.me || game.end?.winner;
  const msg = game.error ? esc(game.error) : ok ? esc(game.verdict) : "Let's look at your game.";
  B.innerHTML = `<div class="summary${folded ? ' folded' : ''}"><div class="coach">${COACH}<div class="bubble">${msg}</div></div><div class="graph"></div><div class="tab">
    <div class="r two names"><span></span><span>${esc(nameOf('w'))}</span><span></span><span>${esc(nameOf('b'))}</span></div>
    <div class="r two pics"><span>Players</span><div class="avatar${hi === 'w' ? ' me' : ''}">${photo('w')}</div><span></span><div class="avatar${hi === 'b' ? ' me' : ''}">${photo('b')}</div></div>
    ${ok ? `<div class="r two tall"><span>Accuracy</span><div class="score w">${s.w.acc?.toFixed(1) ?? '-'}</div><span></span><div class="score">${s.b.acc?.toFixed(1) ?? '-'}</div></div><div class="sep"></div>
    ${['brilliant', 'great', 'tricky', 'book', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder'].map(k => row(k, ['tricky', 'book', 'excellent', 'good', 'inaccuracy'].includes(k))).join('')}
    <button class="foldbtn" id="fold" aria-label="Show fewer or more labels">${ICON.up}</button><div class="sep"></div>
    <div class="r two tall" title="An estimate based on accuracy"><span>Game Rating</span><div class="score w">${s.w.rating ?? '-'}</div><span></span><div class="score">${s.b.rating ?? '-'}</div></div><div class="sep"></div>
    <h2>Advanced Stats</h2>${['Opening', 'Tactics', 'Strategy', 'Endgame', 'Time'].map(stat).join('')}
    <button class="statbtn" id="stats">${ICON.bars}View All Stats</button>` : ''}</div></div>`;
  drawGraph(B.querySelector('.graph'));
  if (!ok) return;
  on('fold', () => { folded = !folded; B.firstChild.classList.toggle('folded', folded); });
  on('stats', openStats);
  if (!game.counted) {
    game.counted = true; const t0 = performance.now(), els = [...B.querySelectorAll('[data-n]')];
    const step = t => { const k = clamp((t - t0) / 700, 0, 1); els.forEach(e => e.textContent = Math.round(e.dataset.n * k)); if (k < 1) requestAnimationFrame(step); };
    if (document.visibilityState === 'visible') requestAnimationFrame(step);
  }
}
function openStats() {
  const s = game.stats, r = (n, f) => `<tr><td>${n}</td><td>${f(s.w)}</td><td>${f(s.b)}</td></tr>`, pc = k => x => x[k] == null ? '-' : x[k].toFixed(1);
  dialog('All Stats', `<table><tr><th></th><th>${esc(nameOf('w'))}</th><th>${esc(nameOf('b'))}</th></tr>${r('Accuracy', pc('acc'))}${['Opening', 'Middlegame', 'Endgame', 'Tactics', 'Strategy', 'Time'].map(k => r(k, pc(k))).join('')}${r('Average chance lost per move', x => x.loss?.toFixed(1) + '%')}${r('Average time per move', x => x.spent == null ? '-' : x.spent.toFixed(1) + 's')}${r('Estimated game rating', x => x.rating ?? '-')}</table>`);
}

/* ---- Graph ---- */
function drawGraph(g) {
  const N = Math.max(1, main.length - 1), y = n => 100 - clamp(n.ev.lines[0].win, 2, 98), n = cur();
  const pts = main.map((m, i) => m.ev && [i / N * 100, y(m)]);
  let d = '', last;
  pts.forEach(p => { if (p) { d += d ? `L${p[0]} ${p[1]}` : `M0 100L0 ${p[1]}L${p[0]} ${p[1]}`; last = p; } });
  const notable = ['brilliant', 'great', 'tricky', 'mistake', 'miss', 'blunder'], lastBook = main.findLast?.(m => m.cls === 'book');
  let h = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${d ? `<path d="${d}L${last[0]} 100z" fill="#fff"/>` : ''}<path d="M0 50H100" stroke="#8b8987" stroke-width="2" vector-effect="non-scaling-stroke" opacity=".7"/></svg>`;
  const here = view === 'review' && main.indexOf(n);
  if (here > 0) h += `<div class="cur" style="left:${here / N * 100}%;background:${n.cls ? CLS[n.cls][1] : '#c5c4c2'}"></div>`;
  main.forEach((m, i) => { if (m.cls && pts[i] && (i === here || notable.includes(m.cls) || m === lastBook)) h += `<div class="d${i === here ? ' now' : ''}" style="left:${pts[i][0]}%;top:${pts[i][1]}%;background:${CLS[m.cls][1]}"></div>`; });
  g.innerHTML = h;
}
function bindGraph(g) {
  const at = e => { const r = g.getBoundingClientRect(); return clamp(Math.round((e.clientX - r.left) / r.width * (main.length - 1)), 0, main.length - 1); };
  const jump = e => { const i = at(e); if (main[i] !== cur()) go(main[i]); };
  g.onpointerdown = e => { g.setPointerCapture(e.pointerId); jump(e); };
  g.onpointermove = e => {
    if (e.buttons) return jump(e);
    let h = g.querySelector('.hov'); if (!h) { h = document.createElement('div'); h.className = 'hov'; g.append(h); }
    h.style.left = at(e) / Math.max(1, main.length - 1) * 100 + '%';
  };
  g.onpointerleave = () => g.querySelector('.hov')?.remove();
}

/* ---- Step-by-step review ---- */
let saidFor;
function drawReview() {
  const n = shown(), l = evOf(n)?.lines[0], c = n.cls, fresh = saidFor !== n; saidFor = n;
  const title = !n.parent ? 'Start' : isEnd(n) && !peek ? endText(isEnd(n)) : c ? CLS[c][0] : esc(n.san);
  const showIcon = c && !(isEnd(n) && !peek);
  $('bubble').innerHTML = `<div class="verdict${fresh ? ' in' : ''}">${showIcon ? clsIcon(c) : ''}<span>${title}</span>${chip(l)}</div>${explain || peek ? `<div class="why">${esc(peek ? `${n.san} was the strongest move.` : describe(n))}</div>` : ''}`;
  const last = idx === line.length - 1, alt = !peek && altMove(n);
  const bulb = `<button class="gray${explain ? ' on' : ''}" id="aWhy" title="Explain" aria-label="Explain this move" aria-pressed="${explain}">${ICON.bulb}</button>`;
  const A = $('actions');
  if (peek) A.innerHTML = `<button class="gray" id="aBack" title="Back to the game" aria-label="Back to the game">${ICON.back}</button><button class="green" id="aNext" aria-label="Next move">${ICON.arrow}</button>`;
  else if (alt) A.innerHTML = `${bulb}<button class="gray" id="aBest" title="Show the best move" aria-label="Show the best move">${ICON.starc}</button><button class="gray" id="aNext" title="Next" aria-label="Next move">${ICON.arrow}</button>`;
  else if (['book', 'great', 'brilliant'].includes(c)) A.innerHTML = `${bulb}<button class="green" id="aNext" title="Next" aria-label="Next move">${ICON.arrow}</button>`;
  else A.innerHTML = `<button class="green" id="aNext">${ICON.arrow}<span>${last ? 'Finish' : 'Next'}</span></button>`;
  on('aWhy', () => { explain = !explain; drawReview(); });
  on('aBack', () => { peek = null; refresh(); });
  on('aBest', showBest);
  on('aNext', () => last ? setView('summary') : go(idx + 1));
  drawMoves(); drawGraph($('graph'));
}
const endText = e => !e.winner ? 'Draw' : (e.winner === 'w' ? 'White' : 'Black') + { mate: ' won by checkmate', time: ' won on time', resign: ' won by resignation' }[e.how];
// Steps back and plays the engine's choice on the board, without changing the game.
function showBest() {
  const n = cur(), u = altMove(n); if (!u) return;
  const m = sanOf(n.parent.fen, u), top = evOf(n.parent).lines[0];
  peek = n.parent; refresh(); $('actions').querySelectorAll('button').forEach(b => b.disabled = true);
  const g = game;
  setTimeout(() => {
    if (peek !== n.parent || cur() !== n || g !== game || view !== 'review') return;
    peek = { id: 'peek' + n.id, parent: n.parent, kids: [], fen: m.after, san: m.san, from: m.from, to: m.to, uci: u, color: m.color, piece: m.piece, captured: m.captured, flags: m.flags, ply: n.ply, cls: 'best', best: true, ev: { depth: 1, lines: [{ ...top, pv: top.pv.slice(1) }] } };
    playSound(peek); refresh();
  }, settings.speed + 260);
}

/* ---- Move list ---- */
function mvHtml(n, icons = true) {
  const tint = n.cls && ['brilliant', 'great', 'tricky', 'inaccuracy', 'mistake', 'miss', 'blunder'].includes(n.cls);
  return `<button class="mv${tint ? ' tint' : ''}${n === cur() ? ' on' : ''}" data-id="${n.id}"${tint ? ` style="color:${CLS[n.cls][1]}"` : ''}>${icons ? `<span class="cls">${tint && n.cls !== 'inaccuracy' ? clsIcon(n.cls) : ''}</span>` : ''}<span class="t">${figSan(n.san, n.color)}</span></button>`;
}
function varHtml(n) {
  let h = '', first = true;
  for (let x = n; x; x = x.kids[0]) {
    h += (x.color === 'w' ? `${x.no}. ` : first ? `${x.no}... ` : '') + mvHtml(x, false); first = false;
    if (x !== n) for (const k of x.parent.kids.slice(1)) h += ` (${varHtml(k)}) `;
  }
  return h;
}
function drawMoves() {
  const M = $('moves'); if (!M) return;
  let h = ''; const most = Math.max(1, ...main.map(n => n.spent || 0)), ana = view === 'analysis';
  for (let i = 1; i < main.length;) {
    const w = main[i].color === 'w' ? main[i] : null, b = w ? main[i + 1] : main[i]; i += w ? 2 : 1;
    const t = n => n?.spent != null ? `<div><i style="width:${Math.max(2, 26 * n.spent / most)}px"></i>${n.spent.toFixed(1)}s</div>` : '';
    h += `<div class="row"><span class="n">${(w || b).no}.</span><span>${w ? mvHtml(w) : ''}</span><span>${b ? mvHtml(b) : ''}</span><span class="times">${ana ? t(w) + t(b) : ''}</span></div>`;
    if (ana) for (const n of [w, b]) if (n) for (const k of n.parent.kids) if (k !== n) h += `<div class="var">${varHtml(k)}</div>`;
  }
  if (ana) for (const k of main.at(-1).kids) h += `<div class="var">${varHtml(k)}</div>`;
  M.innerHTML = h || (ana ? '<p class="hint">Move the pieces on the board, or load a game from the Games tab.</p>' : '');
  const sel = M.querySelector('.on');
  if (sel) { const r = sel.getBoundingClientRect(), m = M.getBoundingClientRect(); if (r.top < m.top + 4 || r.bottom > m.bottom - 4) M.scrollTop += r.top - m.top - m.height / 2 + r.height / 2; } else M.scrollTop = 0;
}

/* ---- Engine lines ---- */
function pvHtml(fen, pv, max) {
  const c = new Chess(fen); let h = '';
  pv.slice(0, max).every((u, i) => {
    let m; const no = c.fen().split(' ')[5];
    try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return false; }
    h += `<span data-pv="${i}">${m.color === 'w' ? no + '. ' : i ? '' : no + '... '}${figSan(m.san, m.color)}</span> `;
    return true;
  });
  return h;
}
function drawEngine() {
  if (!$('said')) return;
  const n = cur(), ev = evOf(n), l = ev?.lines[0], over = ev?.over;
  $('depthTxt').textContent = liveOn ? `depth=${ev && !over ? ev.depth : 0} | Stockfish 19 Lite` : 'Engine off';
  const end = isEnd(n), word = { inaccuracy: 'an inaccuracy', mistake: 'a mistake', blunder: 'a blunder', miss: 'a miss', book: 'a book move' };
  const say = end ? `<b style="color:#fff">${endText(end)}</b>` : n.cls ? `<svg class="ic" viewBox="0 0 24 24">${clsIcon(n.cls)}</svg><b style="color:${CLS[n.cls][1]}">${esc(n.san)} is ${word[n.cls] || n.cls}</b>` : n.san ? `<b style="color:#fff">${esc(n.san)}</b>` : '<b style="color:#fff">Start position</b>';
  $('said').innerHTML = `${chip(l)}<p>${say} ${l ? pvHtml(n.fen, l.pv, 5) : ''}</p>`;
  $('lines').innerHTML = !liveOn || over ? '' : (ev?.lines || []).slice(0, settings.lines).map((x, i) => `<div class="ln${openLine === i ? ' open' : ''}" data-ln="${i}">${chip(x)}<div class="pv">${pvHtml(n.fen, x.pv, openLine === i ? 30 : 9)}</div><button aria-label="Show whole line">${ICON.down}</button></div>`).join('');
  $('opName').textContent = openingName(n) || (n.parent ? 'No named opening' : 'Starting position');
}

/* ---- Explore tab ---- */
function drawExplore() {
  const E = $('explore'); if (!E) return;
  const n = cur(), b = book.get(epd(n.fen));
  const kids = (b?.next || []).map(san => { const m = new Chess(n.fen).move(san); return { san, m, name: book.get(epd(m.after))?.name || '', many: book.get(epd(m.after))?.next.length || 0 }; }).sort((x, y) => y.many - x.many);
  E.innerHTML = `<h2>${esc(openingName(n) || 'Opening moves')}</h2>` + (kids.length ? `<div class="list">${kids.map(k => `<button class="game" data-u="${k.m.from + k.m.to + (k.m.promotion || '')}"><span>${figSan(k.san, k.m.color)}</span><small class="x">${k.many || ''}</small><small>${esc(k.name)}</small></button>`).join('')}</div>` : `<p class="hint" style="padding:0">${book.size ? 'This position is out of the opening book.' : 'The opening book is still loading, or there is no connection.'}</p>`);
  E.querySelectorAll('[data-u]').forEach(x => x.onclick = () => play(x.dataset.u));
}
bookReady.then(() => { if (view === 'analysis' && tab !== 'games') refresh(); });

/* ---- Games tab ---- */
let draft = '';
function drawGames(B) {
  const saved = store.get('games', []);
  B.innerHTML = `<div class="pane"><h2>Paste your game</h2><textarea id="pgn" aria-label="PGN" placeholder="Paste one game in PGN format, or drop a .pgn file here">${esc(draft)}</textarea>
    <div class="seg" role="group" aria-label="Depth">${[[12, 'Fast'], [16, 'Normal'], [20, 'Deep']].map(([d, n]) => `<button data-d="${d}" class="${+settings.depth === d ? 'on' : ''}">${n} (${d})</button>`).join('')}</div>
    <p class="err" id="err" hidden></p><button class="green" id="load"><span>Analyse game</span></button>
    ${saved.length ? `<h2>Your saved games</h2><div class="list">${saved.map((g, i) => `<div class="gamerow"><button class="game" data-s="${i}"><span>${esc(g.w)} - ${esc(g.b)}</span><span class="x">${esc(g.r)}</span><small>${esc(g.date)}</small></button><button data-x="${i}" aria-label="Delete saved game" title="Delete">${ICON.close}</button></div>`).join('')}</div>` : ''}</div>`;
  const P = $('pgn'), fail = t => { $('err').textContent = t; $('err').hidden = false; };
  const open = (pgn, ev) => { try { loadPgn(pgn, ev); draft = ''; } catch { fail('That PGN could not be read. Paste one complete game.'); } };
  P.oninput = () => { draft = P.value; };
  P.ondragover = e => { e.preventDefault(); P.classList.add('over'); }; P.ondragleave = () => P.classList.remove('over');
  P.ondrop = async e => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); P.classList.remove('over'); draft = P.value = await f.text(); };
  B.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { settings.depth = +b.dataset.d; applySettings(); B.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); });
  on('load', () => open(P.value));
  B.querySelectorAll('[data-s]').forEach(b => b.onclick = () => open(saved[b.dataset.s].pgn, saved[b.dataset.s].ev));
  B.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { saved.splice(b.dataset.x, 1); store.set('games', saved); drawGames(B); });
}
function save(redraw) {
  if (!game.pgn && main.length < 2) return toast('There is nothing to save yet');
  const list = store.get('games', []), pgn = pgnText(), old = list.findIndex(g => g.pgn === pgn);
  if (old >= 0) list.splice(old, 1);
  game.pgn = pgn;
  const slim = e => ({ depth: e.depth, over: e.over, lines: e.lines.slice(0, 2).map(l => ({ cp: l.cp, mate: l.mate, win: +l.win.toFixed(2), pv: l.pv.slice(0, 8) })) });
  list.unshift({ pgn, w: nameOf('w'), b: nameOf('b'), r: game.h.Result || '*', date: (game.h.Date || '').replaceAll('.', '-'), ev: main.every(n => n.ev) ? main.map(n => slim(n.ev)) : null });
  toast(store.set('games', list.slice(0, 40)) ? 'Saved on this device' : 'Storage is full. Delete a saved game first.');
  if (redraw) { if (tab === 'games') drawPanel(); } else $('love')?.classList.add('loved');
}
function pgnText() {
  if (game.pgn) return game.pgn;
  let c = main[0].fen === START ? new Chess() : new Chess(main[0].fen);
  main.slice(1).forEach(n => c.move(n.san));
  return c.pgn();
}

/* ============================================================
   11. Menus and settings
   ============================================================ */
function menu(e, items) {
  e.stopPropagation(); const m = $('menu'), r = e.currentTarget.getBoundingClientRect();
  m.innerHTML = ''; m.hidden = false;
  for (const [t, f] of items) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { m.hidden = true; f(); }; m.append(b); }
  m.style.left = clamp(r.left, 8, innerWidth - m.offsetWidth - 8) + 'px';
  m.style.top = (r.bottom + m.offsetHeight + 8 > innerHeight ? r.top - m.offsetHeight - 6 : r.bottom + 6) + 'px';
}
document.addEventListener('click', () => { $('menu').hidden = true; });
const copy = (t, ok) => navigator.clipboard.writeText(t).then(() => toast(ok), () => toast('Copying was blocked by the browser'));
function shareMenu(e) {
  menu(e, [
    ['Copy PGN', () => copy(pgnText(), 'PGN copied')],
    ['Copy position (FEN)', () => copy(shown().fen, 'FEN copied')],
    ['Copy link to this game', () => copy(location.href.split('#')[0] + '#pgn=' + encodeURIComponent(pgnText()), 'Link copied')],
    ['Download PGN', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pgnText()], { type: 'application/x-chess-pgn' })); a.download = `${nameOf('w')}-${nameOf('b')}.pgn`.replace(/[^\w.-]+/g, '_'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }],
    ['Flip board', flip], ['Settings', openSettings]
  ]);
}
function dialog(title, html) {
  const d = $('dialog'); d.innerHTML = `<header>${title}<button aria-label="Close" id="dx">${ICON.close}</button></header>${html}`;
  on('dx', () => d.close()); d.onclick = e => { if (e.target === d) d.close(); };
  if (!d.open) d.showModal();
}
function openSettings() {
  const sw = (k, n) => `<div class="set"><span>${n}</span><button class="switch" role="switch" data-k="${k}" aria-label="${n}" aria-checked="${settings[k]}"></button></div>`;
  const sel = (k, n, o) => `<label class="set"><span>${n}</span><select data-k="${k}">${o.map(([v, t]) => `<option value="${v}"${settings[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  dialog('Settings', `<div class="set">Board colour</div><div class="themes">${Object.entries(THEMES).map(([n, [l, d]]) => `<button data-t="${n}" title="${n}" aria-label="${n}" class="${settings.theme === n ? 'on' : ''}" style="--l:${l};--d:${d}"></button>`).join('')}</div>
    ${sel('speed', 'Piece animation', [[0, 'None'], [120, 'Fast'], [200, 'Normal'], [380, 'Slow']])}${sw('sound', 'Sounds')}${sw('coords', 'Coordinates')}${sw('bar', 'Evaluation bar')}${sw('arrows', 'Arrows in the review')}${sw('nextArrow', 'Best move arrow in analysis')}${sw('photos', 'Player photos from chess.com')}
    ${sel('lines', 'Engine lines', [[1, '1'], [2, '2'], [3, '3'], [5, '5']])}${sel('liveDepth', 'Analysis depth', [[18, '18'], [22, '22'], [28, '28'], [40, '40']])}
    <label class="set"><span>Your chess.com name</span><input id="meName" value="${esc(settings.me)}" spellcheck="false"></label>
    <div class="about">Engine: <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a> (GPL-3.0). Puzzles: <a href="https://database.lichess.org/#puzzles">Lichess</a> (CC0). Opening names: <a href="https://github.com/lichess-org/chess-openings">Lichess</a> (CC0).</div>`);
  const D = $('dialog'), after = () => { applySettings(); refresh(); };
  D.querySelectorAll('.switch').forEach(b => b.onclick = () => { b.setAttribute('aria-checked', settings[b.dataset.k] = !settings[b.dataset.k]); after(); });
  D.querySelectorAll('select').forEach(s => s.onchange = () => { settings[s.dataset.k] = +s.value; if (s.dataset.k === 'lines') cur().live = null; after(); });
  D.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { settings.theme = b.dataset.t; D.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b)); after(); });
  $('meName').onchange = e => { settings.me = e.target.value.trim(); applySettings(); my.user = ''; if (page === 'games') openGames(); };
}

/* ============================================================
   12. Moving pieces, mouse and keyboard
   ============================================================ */
function play(uci) {
  const n = cur(), m = sanOf(n.fen, uci);
  if (!m) return false;
  if (view === 'puzzle') return puzzleMove(uci);
  if (view === 'play') return duelMove(uci);
  if (runToken) { toast('The review is still running'); return false; }
  if (view !== 'analysis' || tab === 'games') { const at = n; view = 'analysis'; tab = 'analysis'; [line, idx] = pathTo(at); clearInterval(playing); playing = null; drawPanel(); }
  let k = n.kids.find(x => x.uci === uci);
  if (!k) { k = mkNode(n, m); if (!game.loaded && n === main.at(-1)) { main.push(k); game.pgn = ''; game.reviewed = false; } }
  go(k);
  return true;
}
function closePromo() { $('promo').hidden = true; }
function tryMove(from, to) {
  const ms = new Chess(cur().fen).moves({ square: from, verbose: true }).filter(m => m.to === to);
  if (!ms.length) return false;
  if (!ms[0].promotion) return play(from + to);
  const p = $('promo'), c = ms[0].color, [x, y] = xy(to);
  p.innerHTML = [...'qnrb'].map(t => `<button data-p="${t}" aria-label="${NAME[t]}"><img src="${PIECE[c + t]}" alt=""></button>`).join('');
  p.style.cssText = `left:${x * 12.5}% !important;${y < 4 ? 'top:0' : 'bottom:0'}`; p.style.setProperty('left', x * 12.5 + '%', 'important'); p.style.setProperty(y < 4 ? 'top' : 'bottom', '0', 'important');
  p.hidden = false;
  p.querySelectorAll('button').forEach(b => b.onclick = () => { closePromo(); play(from + to + b.dataset.p); });
  return true;
}
const squareAt = e => { const r = $('board').getBoundingClientRect(); let x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); if (x < 0 || y < 0 || x > 7 || y > 7) return null; if (flipped) { x = 7 - x; y = 7 - y; } return FILES[x] + (8 - y); };
let drag = null;
$('board').oncontextmenu = e => e.preventDefault();
$('board').onpointerdown = e => {
  if (e.target.closest('#promo')) return;
  const sq = squareAt(e); if (!sq) return;
  closePromo();
  if (e.button === 2) { drag = { right: sq }; return; }
  if (e.button || peek || (view === 'puzzle' && !puzzleTurn()) || (view === 'play' && !duelTurn())) return;
  if (drawn.length) { drawn = []; drawArrows(); }
  const was = selected;
  if (was && was !== sq && tryMove(was, sq)) { selected = null; drawMarks(); return; }
  const turn = cur().fen.split(' ')[1], o = onBoard.find(o => o.sq === sq && o.key[0] === turn);
  selected = o ? sq : null;
  if (o) { drag = { o, from: sq, was, x: e.clientX, y: e.clientY }; $('board').setPointerCapture(e.pointerId); }
  drawMarks();
};
$('board').onpointermove = e => {
  if (!drag?.o) return;
  if (!drag.live && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
  drag.live = true; drag.o.el.classList.add('drag');
  const r = $('board').getBoundingClientRect(), s = r.width / 8;
  drag.o.el.style.transform = `translate(${e.clientX - r.left - s / 2}px,${e.clientY - r.top - s / 2}px)`;
};
$('board').onpointerup = e => {
  const d = drag, sq = squareAt(e); drag = null;
  if (!d) return;
  if (d.right) {
    if (!sq) return; const i = drawn.findIndex(x => x.from === d.right && x.to === sq);
    if (i >= 0) drawn.splice(i, 1); else drawn.push({ from: d.right, to: sq });
    drawArrows(); drawMarks(); return;
  }
  if (d.live) {
    const back = () => { const [x, y] = xy(d.o.sq); d.o.el.style.transform = `translate(${x * 100}%,${y * 100}%)`; };
    if (!sq || sq === d.from || !tryMove(d.from, sq)) back(); else if (!$('promo').hidden) back();
    requestAnimationFrame(() => d.o.el.classList.remove('drag'));
  } else if (d.was === d.from) { selected = null; drawMarks(); }
};
$('board').onpointercancel = () => { if (drag?.o) { drag.o.el.classList.remove('drag'); drag = null; refresh(); } };

$('body').addEventListener('click', e => {
  const m = e.target.closest('[data-id]'); if (m) return go(byId.get(+m.dataset.id));
});
document.addEventListener('keydown', e => {
  if (page === 'games' || page === 'pick' || e.target.matches('textarea, input, select') || $('dialog').open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (pop && popKey(e)) return;
  const k = { ArrowLeft: () => go(peek ? idx : idx - 1), ArrowRight: () => go(idx + 1), ArrowUp: () => go(0), ArrowDown: () => go(line.length - 1), f: flip }[e.key];
  if (!k || (view === 'summary' && e.key !== 'f')) return;
  e.preventDefault(); k();
});

/* ============================================================
   13. Left menu and My Games
   ============================================================ */
let page = 'board', stash = null;
$('rail').innerHTML = [['play', 'versus', 'Play vs PC'], ['games', 'mine', 'My Games'], ['puzzles', 'puzzle', 'Puzzles'], ['board', 'scan', 'Analysis'], ['settings', 'gear', 'Settings']].map(([k, i, n]) => `<button data-go="${k}" title="${n}" aria-label="${n}">${ICON[i]}${n}</button>`).join('');
$('rail').querySelectorAll('button').forEach(b => b.onclick = () => ({ play: openPlay, games: openGames, puzzles: openPuzzles, board: openBoard, settings: openSettings })[b.dataset.go]());

function showPage(p) {
  closePop();
  page = p;
  const wide = p === 'games' || p === 'pick';
  $('page').hidden = !wide; $('app').hidden = wide;
  $('rail').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.go === (p === 'pick' ? 'play' : p)));
  if (!location.hash.startsWith('#pgn')) history.replaceState(null, '', p === 'board' ? location.pathname + location.search : '#' + (p === 'pick' ? 'play' : p));
}
// Remembers the open game while the board is used for puzzles or a game against the computer.
function keepBoard() { if (view !== 'puzzle' && view !== 'play' && (game.loaded || main.length > 1)) stash = { game, main, line, idx, view, tab, flipped, byId }; }
// Back to the board, with the game that was open before.
function openBoard() {
  if (view !== 'puzzle' && view !== 'play') return setView(view);
  const s = stash; stash = null;
  if (!s) { newGame(); flipped = false; return setView('analysis', 'games'); }
  stopAll(); ({ game, main, line, idx, tab, flipped, byId } = s);
  drawCoords(); view = s.view;
  if (game.loaded && !game.reviewed) startReview(); else { const i = idx, l = line; setView(s.view); line = l; idx = i; refresh(); }
}

const my = { user: '', games: [], left: [], type: 'all', res: 'all', find: '', shown: 50, msg: '' };
async function openGames() {
  clearInterval(playing); playing = null; showPage('games');
  $('page').innerHTML = `<div><div class="ptop"><h1>My Games</h1><span id="gInfo"></span></div>
    <div class="filters" id="gF">${[['all', 'All'], ['rapid', 'Rapid'], ['blitz', 'Blitz'], ['bullet', 'Bullet'], ['daily', 'Daily']].map(([k, n]) => `<button data-type="${k}">${n}</button>`).join('')}<i></i>${[['win', 'Won'], ['loss', 'Lost'], ['draw', 'Drawn']].map(([k, n]) => `<button data-res="${k}">${n}</button>`).join('')}<input id="gFind" placeholder="Search opponent" aria-label="Search opponent" value="${esc(my.find)}" spellcheck="false"></div>
    <div class="glist" id="gList"></div><div class="more" id="gMore"></div></div>`;
  $('gF').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.type) my.type = b.dataset.type; else my.res = my.res === b.dataset.res ? 'all' : b.dataset.res; my.shown = 50; drawMine(); };
  $('gFind').oninput = e => { my.find = e.target.value; my.shown = 50; drawMine(); };
  $('gList').onclick = e => { const b = e.target.closest('[data-i]'); if (b) openMine(my.games[b.dataset.i]); };
  new IntersectionObserver(x => { if (x[0].isIntersecting && my.more) { my.shown += 50; drawMine(); } }, { rootMargin: '600px' }).observe($('gMore'));
  drawMine();
  await loadMine();
}
const getJson = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)));
async function loadMine() {
  const user = settings.me.trim().toLowerCase(), api = 'https://api.chess.com/pub/player/' + encodeURIComponent(user) + '/games/archives';
  if (my.busy === user) return;
  my.busy = user;
  if (my.user !== user) Object.assign(my, { user, games: [], done: new Set() });
  my.msg = 'Loading your games...'; drawMine();
  try {
    const { archives } = await getJson(api), newest = archives.at(-1);
    // Newest month first. The current month is always read again, so new games show up.
    for (const a of archives.reverse()) {
      if (my.busy !== user) return;
      if (my.done.has(a) && a !== newest) continue;
      const got = (await getJson(a)).games.filter(g => g.rules === 'chess' && g.pgn), old = new Set(my.games.map(g => g.url));
      my.games.push(...got.filter(g => !old.has(g.url)).map(g => ({
        url: g.url, pgn: g.pgn, t: g.end_time, type: g.time_class, w: g.white, b: g.black, acc: g.accuracies, side: g.white.username.toLowerCase() === user ? 'w' : 'b', moves: +(g.pgn.match(/(\d+)\.+ [^{}]*(?:\{[^}]*\}[^{}\d]*)*$/)?.[1] || g.pgn.match(/\d+(?=\.+ )/g)?.at(-1) || 0)
      })));
      my.games.sort((x, y) => y.t - x.t); my.done.add(a); drawMine();
    }
    my.msg = my.games.length ? '' : 'No games found.';
  } catch (e) { my.msg = e.message === '404' ? 'chess.com has no player with that name. Change it in Settings.' : 'chess.com could not be reached. Try again in a moment.'; }
  my.busy = ''; drawMine();
}
const resultOf = g => { const a = g[g.side].result, b = g[g.side === 'w' ? 'b' : 'w'].result; return a === 'win' ? 'win' : b === 'win' ? 'loss' : 'draw'; };
function drawMine() {
  const L = $('gList'); if (!L) return;
  document.querySelectorAll('#gF button').forEach(b => b.classList.toggle('on', b.dataset.type === my.type || b.dataset.res === my.res));
  const q = my.find.trim().toLowerCase();
  const list = my.games.map((g, i) => [g, i]).filter(([g]) => (my.type === 'all' || g.type === my.type) && (my.res === 'all' || resultOf(g) === my.res) && (!q || g[g.side === 'w' ? 'b' : 'w'].username.toLowerCase().includes(q)));
  my.more = list.length > my.shown;
  const score = (g, c) => resultOf(g) === 'draw' ? '½' : g[c].result === 'win' ? 1 : 0;
  L.innerHTML = list.slice(0, my.shown).map(([g, i]) => {
    const r = resultOf(g), man = c => `<span class="${g.side === c ? 'me' : ''}"><u class="${c}"></u>${esc(g[c].username)} <small>(${esc(g[c].rating)})</small></span>`, ac = g.acc?.[g.side === 'w' ? 'white' : 'black'];
    return `<button class="g" data-i="${i}" title="Review this game">${ICON[g.type] || ICON.rapid}<span class="pl">${man('w')}${man('b')}</span><span class="sc"><span>${score(g, 'w')}</span><span>${score(g, 'b')}</span></span><span class="res ${r}">${{ win: '+', loss: '−', draw: '=' }[r]}</span><span class="num hide" title="Accuracy">${ac ? ac.toFixed(1) + '%' : ''}</span><span class="num hide" title="Moves">${g.moves || ''}</span><span class="num">${new Date(g.t * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: '2-digit' })}</span></button>`;
  }).join('');
  $('gInfo').textContent = `${my.user || settings.me}${my.games.length ? ' · ' + list.length.toLocaleString() + (list.length === 1 ? ' game' : ' games') : ''}`;
  $('gMore').textContent = my.msg || (list.length ? '' : 'No games match.');
}
function openMine(g) { stash = null; view = 'analysis'; try { loadPgn(g.pgn); } catch { toast('This game could not be opened'); } }

/* ============================================================
   14. Puzzles (Lichess, rated 1900 and above)
   ============================================================ */
const LEVELS = [['1900', 1900, 2100], ['2100', 2100, 2300], ['2300', 2300, 2600], ['2600+', 2600, 9999]];
const pz = Object.assign({ rating: 1900, solved: 0, streak: 0, level: 0, theme: '' }, store.get('puzzles', {}));
const keepPz = () => store.set('puzzles', { rating: pz.rating, solved: pz.solved, streak: pz.streak, level: pz.level, theme: pz.theme, seen: (pz.seen || []).slice(-400) });
let pzDir = 'puzzles/', pzIndex = null, pzRun = 0; const shards = new Map();
const words = t => t.replace(/([A-Z]|\d+)/g, ' $1').toLowerCase().replace(/^./, x => x.toUpperCase());

async function shard(name) {
  if (shards.has(name)) return shards.get(name);
  const r = await fetch(pzDir + name); if (!r.ok) throw new Error('missing');
  const buf = await r.arrayBuffer(), h = new Uint8Array(buf, 0, 2);
  const text = h[0] === 31 && h[1] === 139 ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(buf);
  if (shards.size > 3) shards.delete(shards.keys().next().value);
  const list = text.split('\n'); shards.set(name, list); return list;
}
function openPuzzles() {
  if (view === 'puzzle' && page === 'puzzles') return;
  keepBoard();
  nextPuzzle();
}
async function nextPuzzle() {
  const run = ++pzRun; stopAll();
  newGame(); pz.state = 'load'; pz.p = null; setView('puzzle');
  try {
    // The puzzle files may sit in a puzzles folder or next to this page.
    pzIndex ||= await getJson('puzzles/index.json').catch(() => { pzDir = ''; return getJson('index.json').catch(e => { pzDir = 'puzzles/'; throw e; }); });
    const [, lo, hi] = LEVELS[pz.level], files = pzIndex.bands.filter(b => b.from >= lo && b.from < hi).flatMap(b => b.files);
    const code = pz.theme && pzIndex.themes.indexOf(pz.theme).toString(36), seen = new Set(pz.seen || []);
    let row;
    for (let tries = 0; tries < 6 && !row; tries++) {
      // Larger files are picked more often, so every puzzle has the same chance.
      let k = Math.random() * files.reduce((s, f) => s + f[1], 0); const f = files.find(x => (k -= x[1]) < 0) || files[0];
      let list = await shard(shards.size && tries === 0 && files.find(x => shards.has(x[0]))?.[0] && Math.random() < .9 ? files.find(x => shards.has(x[0]))[0] : f[0]);
      if (run !== pzRun) return;
      if (code) list = list.filter(x => ('.' + x.split('|')[3] + '.').includes('.' + code + '.'));
      for (let n = 0; n < 30 && list.length && !row; n++) { const x = list[Math.floor(Math.random() * list.length)]; if (!seen.has(x.slice(x.lastIndexOf('|') + 1))) row = x; }
    }
    if (!row) { pz.state = 'none'; return drawPanel(); }
    const [pos, mv, rating, th, id] = row.split('|');
    pz.p = { moves: mv.split(' '), rating: +rating, themes: th.split('.').filter(Boolean).map(t => pzIndex.themes[parseInt(t, 36)]), id };
    pz.seen = [...(pz.seen || []), id]; pz.at = 0; pz.clean = true; pz.gain = null;
    newGame(pos + ' 0 1'); flipped = pos.split(' ')[1] === 'w'; drawCoords(); $('pieces').innerHTML = ''; onBoard = [];
    pz.state = 'wait'; setView('puzzle');
    setTimeout(() => { if (run !== pzRun || view !== 'puzzle') return; step(); pz.state = 'solve'; drawPanel(); }, 650);
  } catch { if (run === pzRun && view === 'puzzle') { pz.state = 'error'; drawPanel(); } }
}
// Plays the next move of the solution.
function step(tag) {
  const n = main.at(-1), k = mkNode(n, sanOf(n.fen, pz.p.moves[pz.at++])); k.tag = tag; main.push(k); go(k); return k;
}
const puzzleTurn = () => pz.state === 'solve' && cur() === main.at(-1);
function puzzleMove(uci) {
  if (!puzzleTurn()) return false;
  const want = pz.p.moves[pz.at], n = cur(), m = sanOf(n.fen, uci), run = pzRun;
  if (uci === want || /#$/.test(m.san)) {
    if (uci !== want) pz.p.moves = [...pz.p.moves.slice(0, pz.at), uci];
    step('ok');
    if (pz.at >= pz.p.moves.length) { finishPuzzle(true); return true; }
    pz.state = 'wait'; drawPanel();
    setTimeout(() => { if (run !== pzRun || view !== 'puzzle') return; main.at(-1).tag = null; step(); pz.state = 'solve'; pz.good = true; drawPanel(); }, 480);
    return true;
  }
  failed();
  const bad = mkNode(n, m); bad.tag = 'bad'; go(bad); pz.state = 'wrong'; drawPanel();
  setTimeout(() => { if (run !== pzRun || view !== 'puzzle') return; n.kids = n.kids.filter(x => x !== bad); byId.delete(bad.id); go(n); pz.state = 'solve'; pz.good = false; drawPanel(); }, 750);
  return true;
}
function score(win) {
  let d = Math.round(24 * ((win ? 1 : 0) - 1 / (1 + 10 ** ((pz.p.rating - pz.rating) / 400))));
  d = win ? Math.max(1, d) : Math.min(-1, d);
  pz.rating = Math.max(100, pz.rating + d); pz.gain = d; pz.streak = win ? pz.streak + 1 : 0; if (win) pz.solved++;
  keepPz();
}
function failed() { if (pz.clean) { pz.clean = false; score(false); } }
function finishPuzzle() { if (pz.clean) score(true); pz.state = 'done'; pz.good = null; drawPanel(); }
function showSolution() {
  failed(); const run = pzRun; pz.state = 'show'; go(main.at(-1)); drawPanel();
  const t = setInterval(() => { if (run !== pzRun || view !== 'puzzle') return clearInterval(t); if (pz.at >= pz.p.moves.length) { clearInterval(t); pz.state = 'done'; return drawPanel(); } step(pz.at % 2 ? 'ok' : null); }, 800);
}
function drawPuzzle() {
  const B = $('body'), F = $('foot'), s = pz.state, p = pz.p, me = flipped ? 'b' : 'w', over = s === 'done';
  $('head').innerHTML = head1('', ICON.puzzle, 'Puzzles', '', true);
  const king = `<img src="${PIECE[me + 'k']}" alt="">`, side = me === 'w' ? 'White' : 'Black';
  const say = s === 'load' ? ['', 'Loading...', 'Finding a puzzle for you'] : s === 'none' ? ['', 'Nothing found', 'Try another theme or level'] : s === 'error' ? ['', 'No puzzles here', 'Check that the puzzles folder is uploaded']
    : s === 'wrong' ? [TAG.bad[1], 'Not this one', 'Try something else'] : over ? (pz.clean ? [TAG.ok[1], 'Solved', 'Rated ' + p.rating] : [clsIcon('book'), 'Finished', 'Rated ' + p.rating])
    : s === 'show' ? [king, 'Solution', 'Watch the moves'] : pz.good && main.length > 2 ? [TAG.ok[1], 'Good move', 'Keep going'] : [king, side + ' to move', 'Find the best move'];
  const gain = pz.gain == null ? '' : `<em class="${pz.gain >= 0 ? 'up' : 'dn'}">${pz.gain >= 0 ? '+' : ''}${pz.gain}</em>`;
  const usable = (pzIndex?.themes || []).filter(t => !/^(oneMove|short|long|veryLong|master|masterVsMaster|superGM|crushing|advantage|equality|mate)$/.test(t)).sort();
  B.innerHTML = `<div class="pz"><div class="turn">${say[0]}<div><b>${say[1]}</b><span>${say[2]}</span></div></div>
    <div class="trio"><div><b>${pz.rating}${gain}</b><span>Rating</span></div><div><b>${pz.streak}</b><span>Streak</span></div><div><b>${pz.solved}</b><span>Solved</span></div></div>
    <label>Level<div class="seg four">${LEVELS.map(([n], i) => `<button data-l="${i}" class="${pz.level === i ? 'on' : ''}">${n}</button>`).join('')}</div></label>
    <label>Theme<select id="pTheme"><option value="">All themes</option>${usable.map(t => `<option value="${t}"${pz.theme === t ? ' selected' : ''}>${words(t)}</option>`).join('')}</select></label>
    ${over ? `<div class="tags">${p.themes.map(t => `<span>${words(t)}</span>`).join('')}</div>` : ''}</div>`;
  F.className = '';
  F.innerHTML = over ? `<div class="duo"><button class="gray text" id="pAna">${ICON.scan}Analyse</button><button class="gray text" id="pAgain">${ICON.flip}Retry</button><button class="green" id="pNext"><span>Next Puzzle</span></button></div>`
    : s === 'load' ? '' : s === 'none' || s === 'error' ? '<button class="green" id="pNext"><span>Try again</span></button>' : `<div class="duo"><button class="gray text" id="pHint">${ICON.bulb}Hint</button><button class="gray text" id="pSol">${ICON.starc}Solution</button></div>`;
  ['pHint', 'pSol'].forEach(i => { if ($(i)) $(i).disabled = s !== 'solve'; });
  on('pHint', () => { go(main.at(-1)); hintSq = pz.p.moves[pz.at].slice(0, 2); failed(); drawPanel(); drawMarks(); });
  on('pSol', showSolution); on('pNext', nextPuzzle);
  on('pAna', () => { stash = null; main.forEach(n => n.tag = null); setView('analysis', 'analysis'); });
  on('pAgain', () => { const root = main[0]; root.kids = []; main = line = [root]; idx = 0; pz.at = 0; pz.clean = false; pz.good = null; pz.gain = null; const run = ++pzRun; pz.state = 'wait'; refresh(); drawPanel(); setTimeout(() => { if (run === pzRun && view === 'puzzle') { step(); pz.state = 'solve'; drawPanel(); } }, 600); });
  B.querySelectorAll('[data-l]').forEach(b => b.onclick = e => { e.preventDefault(); pz.level = +b.dataset.l; keepPz(); nextPuzzle(); });
  $('pTheme').onchange = e => { pz.theme = e.target.value; keepPz(); nextPuzzle(); };
}

/* ============================================================
   15. Play vs PC
   ============================================================ */
let duel = null, duelRun = 0, rival = null;
const taste = Object.assign({ name: 'Jack', side: 'r' }, store.get('taste', {}));

function openPlay() {
  if (view === 'play' && page === 'play' && !duel?.over) return;
  if (!duel) { const s = store.get('duel', null), p = s && PLAYERS.find(p => p.name === s.name); if (p) return startDuel(p, s.me, s.moves); }
  if (duel && !(duel.over && page === 'play')) return resumeDuel();
  openPick();
}
function openPick() {
  clearInterval(playing); playing = null; showPage('pick');
  $('page').innerHTML = `<div><div class="ptop"><h1>Play vs PC</h1></div>
    <div class="foes" id="foes">${PLAYERS.map(p => `<button data-n="${esc(p.name)}"><img src="${p.photo}" alt=""><b>${esc(p.name)}</b><span>${p.rating || 'Unlimited'}</span><em>${STYLES[p.style]?.label || ''}</em></button>`).join('')}</div>
    <div class="begin"><div class="seg" id="side" role="group" aria-label="Your colour">${[['w', 'White'], ['r', 'Random'], ['b', 'Black']].map(([k, n]) => `<button data-side="${k}">${n}</button>`).join('')}</div><button class="green" id="goPlay"><span></span></button></div></div>`;
  const draw = () => {
    $('foes').querySelectorAll('button').forEach(b => { const o = b.dataset.n === taste.name; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); });
    $('side').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.side === taste.side));
    $('goPlay').firstChild.textContent = 'Play ' + taste.name; store.set('taste', taste);
  };
  if (!PLAYERS.some(p => p.name === taste.name)) taste.name = PLAYERS[0].name;
  $('foes').onclick = e => { const b = e.target.closest('button'); if (b) { taste.name = b.dataset.n; draw(); } };
  $('side').onclick = e => { const b = e.target.closest('button'); if (b) { taste.side = b.dataset.side; draw(); } };
  on('goPlay', () => startDuel(PLAYERS.find(p => p.name === taste.name), taste.side === 'r' ? 'wb'[Math.floor(Math.random() * 2)] : taste.side));
  draw();
}
function startDuel(p, me, moves = []) {
  keepBoard(); duelRun++; newGame();
  const you = settings.me || 'You', d = new Date(), two = x => String(x).padStart(2, '0');
  game.h = { Event: EVENT, Site: 'Game Review', Date: [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('.'), Round: '-', White: me === 'w' ? you : p.name, Black: me === 'w' ? p.name : you, Result: '*' };
  if (p.rating) game.h[me === 'w' ? 'BlackElo' : 'WhiteElo'] = String(p.rating);
  game.me = me;
  for (const u of moves) { const n = main.at(-1), m = sanOf(n.fen, u); if (!m) break; main.push(mkNode(n, m)); }
  duel = { p, me, over: false, sure: false, error: '', s: { game, main, byId } };
  $('pieces').innerHTML = ''; onBoard = [];
  loadPeople(); saveDuel(); resumeDuel();
}
function resumeDuel() {
  if (main !== duel.s.main) keepBoard();
  stopAll();
  ({ game, main, byId } = duel.s); line = main; idx = main.length - 1; flipped = duel.me === 'b';
  setView('play');
  const end = !duel.over && duelEnd(); if (end) return finishDuel(...end);
  botMove();
}
const saveDuel = () => store.set('duel', duel && !duel.over ? { name: duel.p.name, me: duel.me, moves: main.slice(1).map(n => n.uci) } : null);
const duelTurn = () => duel && !duel.over && cur() === main.at(-1) && cur().fen.split(' ')[1] === duel.me;
// The whole game is replayed, so repeated positions count.
function duelChess() { const c = new Chess(); main.slice(1).forEach(n => c.move(n.san)); return c; }
function duelEnd() {
  const c = duelChess();
  if (c.isCheckmate()) return [main.at(-1).color, 'mate'];
  if (c.isStalemate()) return [null, 'stalemate'];
  if (c.isThreefoldRepetition()) return [null, 'repetition'];
  if (c.isInsufficientMaterial()) return [null, 'not enough pieces to win'];
  if (c.isDraw()) return [null, 'the 50-move rule'];
  return null;
}
function addMove(uci) {
  const n = main.at(-1), m = sanOf(n.fen, uci); if (!m) return false;
  const k = mkNode(n, m); main.push(k); duel.sure = false;
  const end = duelEnd(); if (end) finishDuel(...end, true);
  go(k); saveDuel(); drawDuel();
  return true;
}
function duelMove(uci) {
  if (!duelTurn() || !addMove(uci)) return false;
  botMove(); return true;
}
function finishDuel(winner, how, quiet) {
  duelRun++; duel.over = true; duel.how = how; duel.sure = false;
  game.end = { winner, how: !winner ? 'draw' : how };
  game.h.Result = winner ? (winner === 'w' ? '1-0' : '0-1') : '1/2-1/2';
  game.h.Termination = winner ? `${nameOf(winner)} won by ${how === 'mate' ? 'checkmate' : 'resignation'}` : 'Draw by ' + how;
  const c = duelChess(); for (const [k, v] of Object.entries(game.h)) c.header(k, v);
  game.pgn = c.pgn(); saveDuel();
  if (!quiet) { go(main.at(-1)); if (main.length > 1) playSound(main.at(-1), true); drawDuel(); }
}
/* ---- How an opponent thinks ----
   1. Known opening moves from its own repertoire.
   2. A search that gives several candidate moves. The rating sets how deep it looks and how exact it is.
   3. Among good moves it prefers the ones that fit its style, and it pays a limited price for that.
   4. A winning position or a mate is never left to taste or luck: it looks deeper and plays the best move. */
const STYLES = {
  // want: what the style likes, in hundredths of a pawn. give: the most it will pay for it.
  // wide: how many moves it considers. calm: below 1 means fewer random slips, to balance a risky style.
  open:      { label: 'Open positions', give: 55, calm: 1.15, want: { open: 20, lines: 10, locked: -10, attack: 2 } },
  solid:     { label: 'Solid defence', give: 35, calm: .85, want: { safe: 9, tension: -4, sac: -25, trade: 5 } },
  sharp:     { label: 'Sharp variations', give: 45, want: { tension: 8, attack: 3, sac: 10, trade: -7 } },
  balanced:  { label: 'Balanced', give: 15, want: { safe: 3, attack: 2 } },
  closed:    { label: 'Closed positions', give: 40, calm: .6, want: { locked: 22, open: -14, trade: -6 } },
  active:    { label: 'Active pieces', give: 35, want: { lines: 6, attack: 3, active: 3, open: 5 } },
  fortress:  { label: 'Defends and trades', give: 40, want: { safe: 7, trade: 14, tension: -5, sac: -25 } },
  attack:    { label: 'Attacks the king', give: 55, wide: 9, calm: .75, want: { attack: 11, check: 14, sac: 14, trade: -8 } },
  sacrifice: { label: 'Brilliant sacrifices', give: 130, wide: 14, calm: .25, want: { sac: 50, attack: 7, check: 12, tension: 3, trade: -10 } },
  master:    { label: 'Full strength', give: 0, want: {} }
};
const REPERTOIRE = {
  open: ['e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nc3 Bb4', 'e4 e5 Nf3 d6 d4 exd4 Nxd4', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4', 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3', 'e4 c6 d4 d5 exd5 cxd5 Bd3', 'e4 d5 exd5 Qxd5 Nc3', 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5', 'd4 Nf6 c4 e6 Nc3 d5 cxd5 exd5'],
  solid: ['d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O', 'd4 Nf6 Bf4 e6 e3 d5 Nf3', 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6', 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6', 'e4 c6 d4 d5 e5 Bf5 Nf3 e6', 'e4 c6 Nf3 d5', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6', 'd4 d5 Nf3 Nf6'],
  sharp: ['e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4', 'e4 e5 Nc3 Nc6 f4', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 e6 d4 d5 Nc3 Bb4 e5 c5', 'e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4', 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7', 'd4 Nf6 Nf3 g6'],
  balanced: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3', 'e4 c5 Nf3 d6 Bb5+', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4', 'e4 e6 d4 d5 Nd2', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7', 'd4 Nf6 c4 e6 Nf3 d5', 'c4 e5 Nc3 Nf6 Nf3 Nc6'],
  closed: ['d4 d5 e3 Nf6 Bd3 e6 f4', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7', 'd4 Nf6 c4 e6 Nc3 Bb4 e3', 'd4 d5 c4 e6 Nc3 Nf6 Nf3', 'd4 d5 c4 c6 e3', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6', 'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7', 'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7', 'e4 e6 Nf3 d5', 'd4 Nf6 Nf3 g6 c4 Bg7 Nc3 O-O e4 d6'],
  active: ['e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4', 'e4 e6 d4 d5 Nc3', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4', 'd4 d5 c4 e6 Nc3 c5 cxd5 exd5', 'd4 Nf6 c4 e6 Nc3 Bb4', 'd4 Nf6 c4 e6 Nf3 b6'],
  fortress: ['d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3', 'd4 Nf6 Nf3 e6 e3', 'd4 Nf6 Nf3 g6 e3', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6', 'e4 e5 Nf3 Nc6 Bc4 Be7', 'e4 e5 Nc3 Nf6', 'd4 d5 c4 e6 Nc3 Be7 Nf3 Nf6', 'd4 d5 c4 e6 Nf3 Nf6', 'd4 d5 Bf4 Nf6'],
  attack: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4', 'e4 e6 d4 d5 Nc3 Nf6 Bg5', 'e4 c6 d4 d5 e5 Bf5 h4', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5', 'd4 Nf6 Nf3 g6 c4 Bg7'],
  sacrifice: ['e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5', 'e4 c5 d4 cxd4 c3 dxc3 Nxc3', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3', 'e4 e6 d4 d5 Nc3 dxe4 Nxe4', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3', 'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6', 'd4 Nf6 Nf3 g6 c4 Bg7']
};
REPERTOIRE.master = REPERTOIRE.balanced;
// First move as White, and answers to 1.e4 as Black.
const FIRST = {
  open: [['e4'], ['e5']], solid: [['d4'], ['c6']], sharp: [['e4'], ['c5']], balanced: [['e4', 'd4', 'c4'], ['e5', 'c6', 'e6']], closed: [['d4'], ['e6']],
  active: [['e4'], ['c5', 'e5']], fortress: [['d4'], ['e5']], attack: [['e4'], ['c5']], sacrifice: [['e4'], ['c5']], master: [['e4', 'd4', 'c4'], ['e5', 'c6', 'e6']]
};
const FULL = { p: 1, n: 3, b: 3.1, r: 5, q: 9, k: 0 }, known = {};
function repertoire(style) {
  return known[style] ||= (REPERTOIRE[style] || []).reduce((map, text) => {
    const c = new Chess();
    for (const san of text.split(' ')) { const at = epd(c.fen()), m = c.move(san), u = m.from + m.to + (m.promotion || ''), list = map.get(at) || []; if (!list.includes(u)) list.push(u); map.set(at, list); }
    return map;
  }, new Map());
}
// What a position looks like from one side.
function look(c, me) {
  const foe = me === 'w' ? 'b' : 'w', files = {}, r = { mat: 0, pawns: 0, men: 0, heavy: 0 }, cells = {}, ours = [];
  for (const row of c.board()) for (const p of row) if (p) {
    cells[p.square] = p; r.mat += (p.color === me ? 1 : -1) * FULL[p.type];
    if (p.type === 'p') { r.pawns++; files[p.square[0]] = 1; } else if (p.type === 'k') r[p.color] = p.square;
    else { r.men++; r.heavy += FULL[p.type]; if (p.color === me) ours.push(p.square); }
  }
  r.lines = 8 - Object.keys(files).length;
  r.locked = Object.values(cells).filter(p => p.type === 'p' && p.color === 'w' && cells[p.square[0] + (+p.square[1] + 1)]?.type === 'p').length;
  const ring = k => { const x = FILES.indexOf(k[0]), y = +k[1], out = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (FILES[x + i] && y + j > 0 && y + j < 9) out.push(FILES[x + i] + (y + j)); return out; };
  const far = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1]));
  r.attack = ring(r[foe]).filter(s => c.isAttacked(s, me)).length + ours.reduce((s, q) => s + (7 - far(q, r[foe])) / 3, 0);
  const mine = ring(r[me]);
  r.safe = mine.filter(s => cells[s]?.color === me && cells[s].type === 'p').length * 1.5 - mine.filter(s => c.isAttacked(s, foe)).length + (/[abcgh]/.test(r[me][0]) && /[18]/.test(r[me][1]) ? 2 : 0);
  // How far forward the pieces stand.
  r.active = ours.reduce((s, q) => s + (me === 'w' ? q[1] - 1 : 8 - q[1]), 0);
  return r;
}
// What a candidate move changes, judged right after it and at the end of the expected line.
function traits(fen, pv) {
  const c = new Chess(fen), me = c.turn(), a = look(c, me);
  const grabs = () => c.moves({ verbose: true }).filter(m => m.captured).length, was = grabs(), mats = [];
  let b, tension = 0, check = 0, z = a;
  pv.slice(0, 8).every((u, i) => {
    try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return false; }
    if (!i) { b = look(c, me); check = c.isCheck() ? 1 : 0; tension = grabs() - was; }
    if (i % 2) { z = look(c, me); mats.push(z.mat); }
    return true;
  });
  // A real sacrifice: still behind after the opponent's answers, not just in the middle of a trade.
  const sac = mats.length > 1 ? clamp(a.mat - Math.max(...mats.slice(0, 3)), 0, 5) : 0;
  return { sac, check, tension: clamp(tension, -4, 4), attack: clamp(b.attack - a.attack, -4, 4), safe: clamp(b.safe - a.safe, -3, 3), active: clamp(b.active - a.active, -3, 3), open: a.pawns - z.pawns, lines: z.lines - a.lines, locked: z.locked - a.locked, trade: a.men - z.men };
}
const blend = (r, lo, hi) => lo + (hi - lo) * clamp((r - 1700) / 700, 0, 1.6);
async function think(engine, p, moves, fen) {
  const c = new Chess(fen), side = c.turn() === 'w' ? 1 : -1, style = STYLES[p.style] || STYLES.balanced, any = a => a[Math.floor(Math.random() * a.length)];
  const legal = c.moves({ verbose: true }); if (legal.length === 1) return legal[0].from + legal[0].to + (legal[0].promotion || '');
  const plan = moves.length < 20 && repertoire(p.style).get(epd(fen));
  if (plan) {
    const first = moves.length === 0 ? FIRST[p.style]?.[0] : moves.join() === 'e2e4' ? FIRST[p.style]?.[1] : null;
    return any(first ? first.map(s => { const m = new Chess(fen).move(s); return m.from + m.to; }) : plan);
  }
  if (!p.rating) return (await engine.run(fen, { moves, multi: 1, time: 1500 })).lines[0].pv[0];
  const now = look(c, c.turn()), ending = now.heavy <= 26;
  const ev = await engine.run(fen, { moves, multi: style.wide || 6, depth: Math.round(blend(p.rating, DEPTH[0], DEPTH[1])) + (ending ? 2 : 0) });
  const good = l => side > 0 ? l.win : 100 - l.win, top = ev.lines[0], won = good(top);
  // Winning clearly, or only a few pieces left: no gambling, calculate properly.
  if (won > 92 || (top.mate != null && won > 50) || now.heavy <= 10 || now.pawns + now.men <= 7) {
    return (await engine.run(fen, { moves, multi: 1, depth: now.men + now.pawns <= 12 ? 16 : 13 })).lines[0].pv[0];
  }
  const loose = blend(p.rating, NOISE[0], NOISE[1]) * (ending || moves.length < 20 ? .5 : 1) * (style.calm || 1), limit = blend(p.rating, LIMIT[0], LIMIT[1]), early = moves.length < 10 && book.get(epd(fen))?.next;
  const names = new Set((early || []).map(s => { const m = new Chess(fen).move(s); return m.from + m.to; }));
  let pick = top, best = -1e9;
  for (const l of ev.lines) {
    const lost = won - good(l), t = lost > limit ? null : traits(fen, l.pv);
    if (!t) continue;
    let like = 0; for (const k in style.want) like += style.want[k] * t[k] * (ending && k !== 'trade' ? .4 : 1);
    if (names.has(l.pv[0])) like += 25;
    const v = clamp(like * TASTE, -style.give * TASTE, style.give * TASTE) - lost * 10 - loose * Math.log(-Math.log(Math.random() * .998 + .001));
    if (v > best) { best = v; pick = l; }
  }
  return pick.pv[0];
}
// Set by test games against Stockfish's own rating scale, at 1700 and at 2400.
const DEPTH = [4, 7], NOISE = [80, 60], LIMIT = [22, 13], TASTE = 1.7;

async function botMove() {
  const d = duel, n = main.at(-1), run = ++duelRun;
  if (d.over || n.fen.split(' ')[1] === d.me) return;
  const wait = new Promise(r => setTimeout(r, (n.ply < 10 ? 450 : 700) + Math.random() * 900));
  const valid = () => run === duelRun && duel === d && view === 'play' && main.at(-1) === n;
  d.error = ''; drawDuel();
  try {
    rival ||= new Engine();
    const uci = await think(rival, d.p, main.slice(1).map(x => x.uci), n.fen);
    await wait;
    if (valid()) addMove(uci);
  } catch (e) {
    rival?.w.terminate(); rival = null;
    if (valid()) { d.error = e.message; drawDuel(); }
  }
}
function takeBack() {
  duelRun++; duel.sure = false;
  do { const n = main.pop(); byId.delete(n.id); main.at(-1).kids = []; } while (main.length > 1 && main.at(-1).fen.split(' ')[1] !== duel.me);
  go(main.at(-1)); saveDuel(); drawDuel(); botMove();
}
function drawDuel() {
  if (view !== 'play') return;
  const d = duel, w = game.end?.winner, mine = main.at(-1).fen.split(' ')[1] === d.me, name = esc(d.p.name);
  const title = d.over ? (!w ? 'Draw' : w === d.me ? 'You won!' : name + ' won') : name;
  const note = d.error ? esc(d.error) : d.over ? (w ? 'By ' + (d.how === 'mate' ? 'checkmate' : 'resignation') : 'By ' + d.how) : mine ? 'Your move' : 'Thinking...', manner = d.over || !d.p.rating ? '' : STYLES[d.p.style]?.label || '';
  $('head').innerHTML = head1('', ICON.versus, 'Play vs PC', '', true);
  $('body').innerHTML = `<div class="duel"><div class="turn"><img src="${d.p.photo}" alt=""><div><b>${title}</b><span>${note}${manner ? ` · ${manner}` : ''}</span></div></div><div class="moves" id="moves"></div></div>`;
  $('foot').className = '';
  $('foot').innerHTML = navHtml(false) + `<div class="duo">${d.over ? `<button class="gray text" id="dNew">${ICON.versus}Opponents</button><button class="gray text" id="dAgain">${ICON.flip}Rematch</button>${main.length > 2 ? '<button class="green" id="dRev"><span>Game Review</span></button>' : ''}`
    : d.error ? '<button class="green" id="dRetry"><span>Try again</span></button>' : `<button class="gray text" id="dBack">${ICON.undo}Undo</button><button class="gray text${d.sure ? ' sure' : ''}" id="dGive">${ICON.flag}${d.sure ? 'Sure?' : 'Resign'}</button>`}</div>`;
  if ($('dBack')) $('dBack').disabled = !main.some(n => n.color === d.me);
  on('nFirst', () => go(0)); on('nPrev', () => go(idx - 1)); on('nNext', () => go(idx + 1)); on('nLast', () => go(line.length - 1));
  on('dBack', takeBack); on('dRetry', botMove);
  on('dGive', () => { if (d.sure) return finishDuel(d.me === 'w' ? 'b' : 'w', 'resign'); d.sure = true; drawDuel(); setTimeout(() => { if (d.sure && duel === d) { d.sure = false; drawDuel(); } }, 3000); });
  on('dNew', () => { duel = null; openPick(); });
  on('dAgain', () => startDuel(d.p, d.me === 'w' ? 'b' : 'w'));
  on('dRev', () => { const pgn = game.pgn; duel = null; stash = null; view = 'analysis'; loadPgn(pgn); });
  drawMoves();
}

/* ============================================================
   16. Small board that plays out a variation
   ============================================================ */
let pop = null, scout = null, press = null;
// The engine lines are redrawn many times a second, so a press is remembered by line and not by element.
$('body').addEventListener('pointerdown', e => {
  if (e.button || view !== 'analysis' || tab !== 'analysis') return;
  const ln = e.target.closest('[data-ln]'), at = ln ? +ln.dataset.ln : e.target.closest('#said') ? 0 : -1, l = at < 0 ? null : evOf(cur())?.lines[at];
  press = l?.pv.length ? { at, l, node: cur(), more: !!e.target.closest('.ln > button'), x: e.clientX, y: e.clientY } : null;
});
document.addEventListener('pointercancel', () => { press = null; });
document.addEventListener('pointerup', e => {
  const p = press; press = null;
  if (!p || p.node !== cur() || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) return;
  if (p.more) { openLine = openLine === p.at ? -1 : p.at; drawEngine(); } else openPop(p.node, p.l, p.at);
});

function openPop(node, l, at) {
  const spot = pop && pop.el.style.cssText; closePop();
  const c = new Chess(node.fen), moves = [], men = [];
  for (const row of c.board()) for (const p of row) if (p) men.push({ key: p.color + p.type, sq: p.square });
  // Where every piece stands after every move. A captured piece has no square.
  const steps = [men.map(m => ({ ...m }))];
  for (const u of l.pv) {
    let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    const now = steps.at(-1).map(x => ({ ...x })), on = s => now.find(x => x.sq === s), mover = on(m.from);
    if (m.captured) on(m.flags.includes('e') ? m.to[0] + m.from[1] : m.to).sq = null;
    mover.sq = m.to; if (m.promotion) mover.key = m.color + m.promotion;
    if (/[kq]/.test(m.flags)) { const k = m.flags.includes('k'); on((k ? 'h' : 'a') + m.to[1]).sq = (k ? 'f' : 'd') + m.to[1]; }
    moves.push(m); steps.push(now);
  }
  if (!moves.length) return;
  const el = document.createElement('section'); el.id = 'pop'; el.setAttribute('aria-label', 'Variation');
  el.innerHTML = `<header>${chip(l)}<b>Line ${at + 1}</b><button id="popUse" title="Put this line on the main board" aria-label="Put this line on the main board">${ICON.scan}</button><button id="popX" title="Close" aria-label="Close">${ICON.close}</button></header>
    <div class="pview"><div class="pbar"><div></div></div><div class="pboard"><div class="pmarks"></div>${men.map(m => `<img class="pman" alt="" draggable="false" src="${PIECE[m.key]}">`).join('')}<svg viewBox="0 0 8 8" aria-hidden="true"></svg></div></div>
    <div class="pnote" aria-live="polite"><span></span><i></i></div>
    <div class="pmoves">${moves.map((m, k) => `${m.color === 'w' ? m.before.split(' ')[5] + '. ' : k ? '' : m.before.split(' ')[5] + '... '}<button data-k="${k + 1}">${figSan(m.san, m.color)}</button> `).join('')}</div>
    <div class="pnav"><button class="gray" id="popPrev" aria-label="Previous">${ICON.prev}</button><button class="gray" id="popPlay"></button><button class="gray" id="popNext" aria-label="Next">${ICON.next}</button></div>`;
  document.body.append(el);
  pop = { node, l, el, moves, steps, at: 0, evs: [{ lines: [l] }], token: { stop: false }, timer: null };
  if (spot) el.style.cssText = spot;
  else if (innerWidth > 820) {
    const p = $('panel').getBoundingClientRect(), b = $('board').getBoundingClientRect();
    el.style.left = Math.max(8, p.left - el.offsetWidth - 12) + 'px'; el.style.top = clamp(b.top + (b.height - el.offsetHeight) / 2, 8, Math.max(8, innerHeight - el.offsetHeight - 8)) + 'px';
  }
  on('popX', closePop); on('popPrev', () => popGo(pop.at - 1)); on('popNext', () => popGo(pop.at + 1)); on('popPlay', () => pop.timer ? popStop() : popPlay());
  on('popUse', () => {
    let n = pop.node; const upTo = pop.at || pop.moves.length, list = pop.moves.slice(0, upTo);
    for (const m of list) { const u = m.from + m.to + (m.promotion || ''); n = n.kids.find(k => k.uci === u) || mkNode(n, m); }
    closePop(); go(n);
  });
  el.querySelector('.pmoves').onclick = e => { const b = e.target.closest('[data-k]'); if (b) popGo(+b.dataset.k); };
  // The window can be moved by its top bar.
  const H = el.querySelector('header'); let grab = null;
  H.onpointerdown = e => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); grab = [e.clientX - r.left, e.clientY - r.top]; H.setPointerCapture(e.pointerId); };
  H.onpointermove = e => { if (!grab) return; el.style.right = el.style.bottom = 'auto'; el.style.transform = 'none'; el.style.left = clamp(e.clientX - grab[0], 0, innerWidth - el.offsetWidth) + 'px'; el.style.top = clamp(e.clientY - grab[1], 0, innerHeight - 60) + 'px'; };
  H.onpointerup = H.onpointercancel = () => { grab = null; };
  drawPop(); popPlay(); scorePop(pop);
}
function closePop() {
  if (!pop) return;
  clearInterval(pop.timer); pop.token.stop = true; scout?.cancel?.(); pop.el.remove(); pop = null;
}
function popStop() { clearInterval(pop.timer); pop.timer = null; drawPop(); }
function popPlay() {
  const p = pop; if (p.at >= p.moves.length) p.at = 0;
  clearInterval(p.timer); p.timer = setInterval(() => { popStep(p.at + 1); if (p.at >= p.moves.length) popStop(); }, 1250);
  drawPop();
}
function popStep(k) {
  const was = pop.at; pop.at = clamp(k, 0, pop.moves.length);
  if (pop.at === was + 1) playSound(pop.moves[was]);
  drawPop();
}
function popGo(k) { clearInterval(pop.timer); pop.timer = null; popStep(k); }
function popKey(e) {
  if (e.key === ' ' && e.target.matches?.('button')) return false;
  const f = { ArrowLeft: () => popGo(pop.at - 1), ArrowRight: () => popGo(pop.at + 1), ' ': () => pop.timer ? popStop() : popPlay(), Escape: closePop }[e.key];
  if (!f) return false;
  e.preventDefault(); f(); return true;
}
// Scores every position of the line with its own engine, the final one first.
async function scorePop(p) {
  try {
    scout ||= new Engine(); const end = p.moves.length;
    for (const k of [end, ...Array.from({ length: end - 1 }, (_, i) => i + 1)]) {
      const ev = await scout.run(p.moves[k - 1].after, { depth: k === end ? 16 : 13, multi: 1, token: p.token });
      if (p.token.stop) return;
      if (ev?.lines.length) { p.evs[k] = ev; if (p === pop && (p.at === k || !p.evs[p.at])) drawPop(); }
    }
  } catch { scout?.w.terminate(); scout = null; /* the line still plays, with the score it started with */ }
}
function resultText(p) {
  const ev = p.evs[p.moves.length], l = ev?.lines[0]; if (!l) return 'End of the line';
  if (ev.over) return ev.over === 'mate' ? (l.win ? 'White' : 'Black') + ' wins by checkmate' : 'Draw';
  const w = l.win >= 50 ? 'White' : 'Black', v = Math.max(l.win, 100 - l.win);
  const sum = s => s.reduce((t, x) => t + (x.sq ? VALUE[x.key[1]] * (x.key[0] === 'w' ? 1 : -1) : 0), 0), up = sum(p.steps.at(-1));
  return (l.mate != null ? `${w} mates in ${Math.abs(l.mate)}` : v > 88 ? w + ' is winning' : v > 68 ? w + ' is clearly better' : v > 56 ? w + ' is slightly better' : 'Equal position') + (up ? ` · ${up > 0 ? 'White' : 'Black'} +${Math.abs(up)} material` : '');
}
function drawPop() {
  const p = pop, E = p.el, k = p.at, end = k === p.moves.length, last = p.moves[k - 1], mine = flipped ? 'b' : 'w', q = s => E.querySelector(s);
  E.querySelectorAll('.pman').forEach((img, i) => {
    const m = p.steps[k][i]; img.style.opacity = m.sq ? 1 : 0; if (!m.sq) return;
    if (img.dataset.key !== m.key) { img.dataset.key = m.key; img.src = PIECE[m.key]; }
    const [x, y] = xy(m.sq); img.style.transform = `translate(${x * 100}%,${y * 100}%)`; img.style.zIndex = last?.to === m.sq ? 2 : 1;
  });
  q('.pmarks').innerHTML = last ? [last.from, last.to].map(s => { const [x, y] = xy(s); return `<i style="left:${x * 12.5}%;top:${y * 12.5}%"></i>`; }).join('') : '';
  // The next three moves: green for the side at the bottom, orange for the other side. Nearer moves are stronger.
  q('.pboard svg').innerHTML = p.moves.slice(k, k + 3).map((m, i) => arrow(m.from, m.to, m.color === mine ? '#7fb83d' : '#f0901e', [.9, .5, .25][i])).reverse().join('');
  let ev; for (let i = k; i >= 0 && !ev; i--) ev = p.evs[i];
  const l = ev.lines[0], fill = q('.pbar div'), v = l.mate != null ? l.win : clamp(l.win, 4, 96);
  fill.style.transform = `translateY(${(flipped ? -1 : 1) * (100 - v)}%)`;
  const c = q('header .chip'); c.textContent = sayEval(l); c.classList.toggle('neg', l.win < 50);
  q('.pnote span').textContent = end ? resultText(p) : 'Next: ' + (p.moves[k].color === 'w' ? 'White' : 'Black'); q('.pnote i').textContent = k + ' / ' + p.moves.length;
  q('.pnote').classList.toggle('end', end);
  const M = q('.pmoves'); let on = null; M.querySelectorAll('button').forEach(b => { const o = +b.dataset.k === k; b.classList.toggle('on', o); if (o) on = b; });
  M.scrollTop = on ? on.offsetTop - M.clientHeight / 2 + on.offsetHeight / 2 : 0;
  $('popPrev').disabled = !k; $('popNext').disabled = end;
  const P = $('popPlay'), s = p.timer ? 'Pause' : end ? 'Play again' : 'Play'; if (P.title !== s) { P.title = s; P.setAttribute('aria-label', s); P.innerHTML = p.timer ? ICON.pause : ICON.play; }
}

/* ============================================================
   17. Start
   ============================================================ */
$('gear').innerHTML = ICON.gear; $('flip').innerHTML = ICON.flip;
$('gear').onclick = openSettings; $('flip').onclick = flip;
const begin = location.hash;
applySettings(); newGame(); drawCoords(); setView('analysis', 'games');
const shared = begin.match(/^#pgn=(.+)/);
if (shared) { try { loadPgn(decodeURIComponent(shared[1])); } catch { toast('The linked game could not be read'); } }
else if (begin === '#games') openGames(); else if (begin === '#puzzles') openPuzzles(); else if (begin === '#play') openPlay();

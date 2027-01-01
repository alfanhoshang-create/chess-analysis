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
  async search(fen, { depth, multi, onInfo, token }) {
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
      this.w.postMessage('position fen ' + fen);
      this.w.postMessage('go depth ' + depth);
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

// Photo and flag from chess.com, only for games played there.
async function loadPeople() {
  if (!settings.photos || !/chess\.com/i.test((game.h.Site || '') + (game.h.Link || ''))) return;
  const g = game;
  await Promise.all([['w', 'White'], ['b', 'Black']].map(async ([c, k]) => {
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

const showClass = () => view !== 'summary' && view !== 'puzzle' && !(tab === 'games' && view === 'analysis');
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
const photo = c => { const a = game.people[c]?.avatar; return a && /^https:\/\//.test(a) ? `<img src="${esc(a)}" alt="">` : noPhoto(c); };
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
    $(id).innerHTML = `<div class="avatar">${photo(c)}</div><div class="who"><div class="name"><b>${esc(nameOf(c))}</b>${elo && elo !== '?' ? `<i>(${esc(elo)})</i>` : ''}${flag ? `<img src="https://flagcdn.com/w40/${flag}.png" alt="${flag.toUpperCase()}" onerror="this.remove()">` : ''}${game.end?.winner === c ? ICON.crown : ''}</div><div class="taken">${pieces}${diff > 0 ? '+' + diff : ''}</div></div>${clk == null ? '' : `<div class="clock ${c}${turn === c ? ' on' : ''}">${turn === c ? ICON.clock : ''}<span>${hms(clk)}</span></div>`}`;
  }
}

let lastShown;
function refresh() {
  const n = shown(), prev = lastShown; lastShown = n;
  drawCoords();
  drawPieces(prev && prev.parent === n ? prev : n); drawMarks(); drawArrows(); drawBar(); drawPlayers();
  $('board').classList.toggle('can', view === 'analysis' || view === 'puzzle');
  document.body.classList.toggle('puzzle', view === 'puzzle');
  if (view === 'review') drawReview();
  if (view === 'analysis' && tab === 'analysis') { drawEngine(); drawMoves(); live(); }
  if (view === 'analysis' && tab === 'explore') drawExplore();
}
function flip() { flipped = !flipped; $('pieces').innerHTML = ''; onBoard = []; drawCoords(); refresh(); }

/* ============================================================
   10. The side panel
   ============================================================ */
function setView(v, t) {
  showPage(v === 'puzzle' ? 'puzzles' : 'board');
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
  if (e.button || peek || (view === 'puzzle' && !puzzleTurn())) return;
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
  const ln = e.target.closest('[data-ln]'), sp = e.target.closest('[data-pv]');
  if (sp) {
    // Play the clicked engine line onto the board.
    const pv = evOf(cur()).lines[ln ? +ln.dataset.ln : 0].pv.slice(0, +sp.dataset.pv + 1);
    let n = cur();
    for (const u of pv) { const mv = sanOf(n.fen, u); if (!mv) break; n = n.kids.find(k => k.uci === u) || mkNode(n, mv); }
    return go(n);
  }
  if (ln && e.target.closest('button')) { openLine = openLine === +ln.dataset.ln ? -1 : +ln.dataset.ln; drawEngine(); }
});
document.addEventListener('keydown', e => {
  if (page === 'games' || e.target.matches('textarea, input, select') || $('dialog').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = { ArrowLeft: () => go(peek ? idx : idx - 1), ArrowRight: () => go(idx + 1), ArrowUp: () => go(0), ArrowDown: () => go(line.length - 1), f: flip }[e.key];
  if (!k || (view === 'summary' && e.key !== 'f')) return;
  e.preventDefault(); k();
});

/* ============================================================
   13. Left menu and My Games
   ============================================================ */
let page = 'board', stash = null;
$('rail').innerHTML = [['games', 'mine', 'My Games'], ['puzzles', 'puzzle', 'Puzzles'], ['board', 'scan', 'Analysis'], ['settings', 'gear', 'Settings']].map(([k, i, n]) => `<button data-go="${k}" title="${n}" aria-label="${n}">${ICON[i]}${n}</button>`).join('');
$('rail').querySelectorAll('button').forEach(b => b.onclick = () => ({ games: openGames, puzzles: openPuzzles, board: openBoard, settings: openSettings })[b.dataset.go]());

function showPage(p) {
  page = p;
  $('page').hidden = p !== 'games'; $('app').hidden = p === 'games';
  $('rail').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.go === p));
  if (!location.hash.startsWith('#pgn')) history.replaceState(null, '', p === 'board' ? location.pathname + location.search : '#' + p);
}
// Back to the board, with the game that was open before the puzzles.
function openBoard() {
  if (view !== 'puzzle') return setView(view);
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
  if (view !== 'puzzle' && (game.loaded || main.length > 1)) stash = { game, main, line, idx, view, tab, flipped, byId };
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
   15. Start
   ============================================================ */
$('gear').innerHTML = ICON.gear; $('flip').innerHTML = ICON.flip;
$('gear').onclick = openSettings; $('flip').onclick = flip;
const begin = location.hash;
applySettings(); newGame(); drawCoords(); setView('analysis', 'games');
const shared = begin.match(/^#pgn=(.+)/);
if (shared) { try { loadPgn(decodeURIComponent(shared[1])); } catch { toast('The linked game could not be read'); } }
else if (begin === '#games') openGames(); else if (begin === '#puzzles') openPuzzles();

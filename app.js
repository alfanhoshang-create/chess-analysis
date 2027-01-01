import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0/+esm';

const $ = id => document.getElementById(id);
const GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
const START = new Chess().fen();
let fens = [START], moves = [], evals = [], ply = 0, flipped = false, engine, busy = false;

function startEngine() {
  return new Promise((resolve, reject) => {
    const w = new Worker('stockfish-19-lite-single.js');
    const timer = setTimeout(() => reject(new Error('The engine did not start. Check that both engine files are uploaded.')), 30000);
    w.onerror = () => { clearTimeout(timer); reject(new Error('The engine file could not be loaded.')); };
    w.onmessage = e => {
      if (e.data === 'uciok') w.postMessage('isready');
      if (e.data === 'readyok') { clearTimeout(timer); resolve(w); }
    };
    w.postMessage('uci');
  });
}

// Returns the score from White's point of view, plus the best move.
function analyse(fen, depth) {
  const pos = new Chess(fen), whiteToMove = pos.turn() === 'w';
  if (pos.isCheckmate()) return Promise.resolve({ win: whiteToMove ? 0 : 100, text: 'Checkmate' });
  if (pos.isDraw() || pos.isStalemate()) return Promise.resolve({ win: 50, text: 'Draw' });
  return new Promise((resolve, reject) => {
    let score = { type: 'cp', value: 0 };
    engine.onerror = () => reject(new Error('The engine stopped. Reload the page and try again.'));
    engine.onmessage = e => {
      const line = String(e.data);
      const m = line.match(/ score (cp|mate) (-?\d+)/);
      if (m && !/lowerbound|upperbound/.test(line)) score = { type: m[1], value: Number(m[2]) };
      if (line.startsWith('bestmove')) {
        const v = whiteToMove ? score.value : -score.value;
        const mate = score.type === 'mate';
        resolve({
          best: line.split(' ')[1],
          win: mate ? (v > 0 ? 100 : 0) : 100 / (1 + Math.exp(-0.00368208 * v)),
          text: mate ? (v > 0 ? 'White' : 'Black') + ' mates in ' + Math.abs(v) : (v > 0 ? '+' : '') + (v / 100).toFixed(2)
        });
      }
    };
    engine.postMessage('position fen ' + fen);
    engine.postMessage('go depth ' + depth);
  });
}

function judge(i) {
  const m = moves[i], before = evals[i], after = evals[i + 1];
  const sign = m.color === 'w' ? 1 : -1;
  const loss = Math.max(0, sign * (before.win - after.win));
  const uci = m.from + m.to + (m.promotion || '');
  m.label = uci === before.best ? 'Best' : loss >= 20 ? 'Blunder' : loss >= 10 ? 'Mistake' : loss >= 5 ? 'Inaccuracy' : 'Good';
  m.accuracy = m.label === 'Best' ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

function bestSan(i) {
  const u = evals[i].best;
  return new Chess(fens[i]).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san;
}

function draw() {
  const pos = new Chess(fens[ply]), last = moves[ply - 1];
  const files = 'abcdefgh';
  $('board').innerHTML = '';
  for (let i = 0; i < 64; i++) {
    const n = flipped ? 63 - i : i, col = n % 8, row = Math.floor(n / 8);
    const name = files[col] + (8 - row), piece = pos.get(name);
    const sq = document.createElement('div');
    sq.className = 'sq' + ((col + row) % 2 ? ' d' : '') + (last && (last.from === name || last.to === name) ? ' hl' : '');
    sq.title = name;
    if (piece) {
      const s = document.createElement('span');
      s.className = piece.color;
      s.textContent = GLYPH[piece.type] + '\uFE0E';
      sq.append(s);
    }
    $('board').append(sq);
  }

  const now = evals[ply];
  $('arrows').innerHTML = '';
  if (now?.best) {
    const xy = s => {
      let x = files.indexOf(s[0]) + .5, y = 8 - Number(s[1]) + .5;
      return flipped ? [8 - x, 8 - y] : [x, y];
    };
    const [x1, y1] = xy(now.best.slice(0, 2)), [x2, y2] = xy(now.best.slice(2, 4));
    $('arrows').innerHTML = `<defs><marker id="head" viewBox="0 0 4 4" refX="2" refY="2" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#1f9d55"/></marker></defs><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f9d55" stroke-width=".17" opacity=".85" marker-end="url(#head)"/>`;
  }

  $('fill').style.height = (now ? now.win : 50) + '%';
  $('bar').className = flipped ? 'flipped' : '';

  let text = now ? 'Evaluation: ' + now.text + '. ' : '';
  if (last?.label) {
    text += `${last.san}: ${last.label}. `;
    if (last.label !== 'Best' && evals[ply - 1].best) text += `Better was ${bestSan(ply - 1)}. `;
  }
  if (now?.best) text += 'Arrow shows the best next move: ' + bestSan(ply) + '.';
  $('info').textContent = text;
  document.querySelectorAll('#moves button').forEach((b, i) => b.classList.toggle('on', i === ply - 1));
}

function listMoves() {
  $('moves').innerHTML = '';
  // Keep White in the left column if the game starts with Black to move.
  if (moves[0]?.color === 'b') $('moves').append(document.createElement('li'));
  moves.forEach((m, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    const number = fens[i].split(' ')[5];
    b.textContent = `${number}${m.color === 'w' ? '.' : '...'} ${m.san}` + (m.label ? ` (${m.label})` : '');
    b.className = m.label || '';
    b.onclick = () => go(i + 1);
    li.append(b);
    $('moves').append(li);
  });
}

function summarise() {
  $('summary').innerHTML = '';
  for (const [color, side] of [['w', 'White'], ['b', 'Black']]) {
    const own = moves.filter(m => m.color === color);
    if (!own.length) continue;
    const count = label => own.filter(m => m.label === label).length;
    const p = document.createElement('p');
    p.textContent = `${side}: accuracy ${(own.reduce((a, m) => a + m.accuracy, 0) / own.length).toFixed(1)}%. Blunders ${count('Blunder')}, mistakes ${count('Mistake')}, inaccuracies ${count('Inaccuracy')}.`;
    $('summary').append(p);
  }
}

function go(n) {
  ply = Math.max(0, Math.min(moves.length, n));
  draw();
}

$('go').onclick = async () => {
  if (busy) return;
  const game = new Chess();
  try {
    game.loadPgn($('pgn').value.trim());
    if (!game.history().length) throw new Error();
  } catch {
    $('status').textContent = 'That PGN could not be read. Paste one complete game.';
    return;
  }
  busy = true;
  $('go').disabled = true;
  moves = game.history({ verbose: true });
  fens = [moves[0].before, ...moves.map(m => m.after)];
  evals = [];
  $('summary').innerHTML = '';
  const h = game.header();
  $('players').textContent = `${h.White || 'White'} vs ${h.Black || 'Black'} ${h.Result || ''}`;
  listMoves();
  go(0);
  try {
    $('status').textContent = 'Starting the engine...';
    engine ||= await startEngine();
    engine.postMessage('ucinewgame');
    for (let i = 0; i < fens.length; i++) {
      $('status').textContent = `Analysing position ${i + 1} of ${fens.length}...`;
      evals[i] = await analyse(fens[i], $('depth').value);
      if (i) judge(i - 1);
      if (ply === i) draw();
    }
    listMoves();
    summarise();
    draw();
    $('status').textContent = 'Analysis complete.';
  } catch (err) {
    engine?.terminate();
    engine = null;
    $('status').textContent = err.message;
  }
  busy = false;
  $('go').disabled = false;
};

$('first').onclick = () => go(0);
$('prev').onclick = () => go(ply - 1);
$('next').onclick = () => go(ply + 1);
$('last').onclick = () => go(moves.length);
$('flip').onclick = () => { flipped = !flipped; draw(); };
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft') go(ply - 1);
  if (e.key === 'ArrowRight') go(ply + 1);
});
draw();

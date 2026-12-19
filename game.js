// "Fuel the Designer": a small Pac-Man style game. You collect coffee beans, and the ghosts of creative burnout chase you.
(function () {
  'use strict';
  const root = document.getElementById('game');
  const canvas = document.getElementById('game-canvas');
  if (!root || !canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const stage = document.getElementById('game-stage');
  const overlay = document.getElementById('game-overlay');
  const ovTitle = document.getElementById('game-ov-title');
  const ovText = document.getElementById('game-ov-text');
  const ovTotal = document.getElementById('game-ov-total');
  const ovBtn = document.getElementById('game-start');
  const elScore = document.getElementById('g-score'), elBest = document.getElementById('g-best');
  const elLives = document.getElementById('g-lives'), elBeans = document.getElementById('g-beans');
  const elLive = document.getElementById('game-live');

  // ---- the mazes: # wall, . coffee bean spot, o coffee cup, - ghost door, P designer, G ghost house ----
  // a wide maze that spreads across the footer, and the original tall one for phones
  const LAYOUTS = {
    wide: {
      raw: [
      '#########################################',
      '#o....###.....##.........##.....###....o#',
      '#.###.###.###.##.###.###.##.###.###.###.#',
      '#.###.###.###.##.###.###.##.###.###.###.#',
      ' .###.###.###...............###.###.###. ',
      '#.###.###.######.###-###.######.###.###.#',
      '#.###.###.######.#GGGGG#.######.###.###.#',
      '#.###.###.....##.#GGGGG#.##.....###.###.#',
      '#.###.#######.##.#######.##.#######.###.#',
      '#.###.#######.##.........##.#######.###.#',
      '#.............##.###.###.##.............#',
      '#.##############.###.###.##############.#',
      '#.##############.###.###.##############.#',
      '#o..................P..................o#',
      '#########################################'
    ],
      pac: [20, 13], house: [20, 7], exit: [20, 4], door: [20.08, 5.5, 20.92, 5.5],
      corners: [[39, 0], [1, 0], [39, 14], [1, 14]],
      starts: [[20, 4], [20, 7], [19, 7], [21, 7]], beanChance: 0.5
    },
    tall: {
      raw: [
      '###################',
      '#........#........#',
      '#o##.###.#.###.##o#',
      '#.................#',
      '#.##.#.#####.#.##.#',
      '#....#...#...#....#',
      '####.### # ###.####',
      '   #.#       #.#   ',
      '####.# ##-## #.####',
      '    .  #GGG#  .    ',
      '####.# ##### #.####',
      '   #.#       #.#   ',
      '####.# ##### #.####',
      '#........#........#',
      '#.##.###.#.###.##.#',
      '#o.#.....P.....#.o#',
      '##.#.#.#####.#.#.##',
      '#....#...#...#....#',
      '#.######.#.######.#',
      '#.................#',
      '###################'
    ],
      pac: [9, 15], house: [9, 9], exit: [9, 7], door: [9.08, 8.5, 9.92, 8.5],
      corners: [[17, 0], [1, 0], [17, 20], [1, 20]],
      starts: [[9, 7], [9, 9], [8, 9], [10, 9]], beanChance: 0.62
    }
  };
  const WIDE_MIN = 700;                                     // stage width (px) from which the wide maze is used
  const ORDER = [[0, -1], [-1, 0], [0, 1], [1, 0]];         // up, left, down, right: the tie-break order
  let L = LAYOUTS.wide, COLS = 41, ROWS = 15, CORNERS = L.corners;
  const GHOSTS = [
    { name: 'Deadline', color: '#7B80D4', mode: 'roam', wait: 0 },
    { name: 'Scope Creep', color: '#E48CAE', mode: 'house', wait: 1.4 },
    { name: 'Client Revisions', color: '#5BB8B2', mode: 'house', wait: 4.6 },
    { name: 'Writer\u2019s Block', color: '#A4A9B2', mode: 'house', wait: 8 }
  ];
  const SPEED = { pac: 6.4, roam: 5.4, fright: 3.3, leave: 3.6, eyes: 11 };
  const FRIGHT_TIME = 8, START_LIVES = 3;
  const BEST_KEY = 'kg-caffeine-best', TOTAL_KEY = 'kg-caffeine-total';
  const API = '/api/coffee';                                // shared counter: every visitor's beans add up (needs the Redis setup, see api/coffee.js)
  const HEADLINE = 'Collect caffeine for me and protect me from the ghosts of creative burnout! \u2615\uD83D\uDC7B';

  let grid = [], tunnel = [];
  let pac, ghosts;
  const S = { spawnT: 99, shine: null, shineT: 1, fx: [], collected: 0, state: 'idle', prev: 'playing', score: 0, lives: START_LIVES, beans: 0, best: 0, time: 0, mode: 'scatter', modeT: 0, frightT: 0, chain: 200, readyT: 0, deadT: 0, popups: [], ended: '' };

  // ---- the board ----
  function setLayout(name) {
    L = LAYOUTS[name]; COLS = L.raw[0].length; ROWS = L.raw.length; CORNERS = L.corners; S.layout = name;
  }
  function parse() {
    grid = L.raw.map(r => r.split(''));
    const rnd = Math.random;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      if (c === 'P' || c === 'G') grid[y][x] = ' ';
      // beans are scattered, not on every path: each spot gets one with some chance, and never right next to the start
      else if (c === '.' && (rnd() > L.beanChance || (Math.abs(x - L.pac[0]) <= 1 && Math.abs(y - L.pac[1]) <= 0))) grid[y][x] = ' ';
    }
    tunnel = grid.map(r => r[0] !== '#' && r[COLS - 1] !== '#');
    // anything the designer can never reach becomes wall
    const seen = grid.map(r => r.map(() => false)), q = [[L.pac[0], L.pac[1]]];
    seen[L.pac[1]][L.pac[0]] = true;
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of ORDER) {
        let nx = x + dx; const ny = y + dy;
        if (nx < 0 || nx >= COLS) { if (!tunnel[y]) continue; nx = (nx + COLS) % COLS; }
        if (ny < 0 || ny >= ROWS || seen[ny][nx] || grid[ny][nx] === '#') continue;
        seen[ny][nx] = true; q.push([nx, ny]);
      }
    }
    S.beans = 0; beanDelay = []; beanCells = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!seen[y][x] && grid[y][x] !== '#') grid[y][x] = '#';
      if (grid[y][x] === '.' || grid[y][x] === 'o') S.beans++;
      if (grid[y][x] === '.') { beanDelay[y * COLS + x] = Math.random() * .8; beanCells.push(y * COLS + x); }
    }
  }
  const isWall = (x, y) => x < 0 || y < 0 || x >= COLS || y >= ROWS || grid[y][x] === '#';
  function open(x, y, door) {
    if (x < 0 || x >= COLS) { if (!tunnel[y]) return false; x = (x + COLS) % COLS; }
    if (y < 0 || y >= ROWS) return false;
    const c = grid[y][x];
    if (c === '#') return false;
    if (c === '-') return !!door;
    return true;
  }

  // ---- people ----
  function makePac() { return { cx: L.pac[0], cy: L.pac[1], dx: 0, dy: 0, t: 0, speed: SPEED.pac, want: null, face: Math.PI }; }
  function makeGhosts() {
    return GHOSTS.map((g, id) => ({ id, name: g.name, color: g.color, cx: L.starts[id][0], cy: L.starts[id][1], dx: id === 0 ? -1 : 0, dy: 0, t: 0, speed: SPEED.roam, mode: g.mode, wait: g.wait, fright: false, eyesT: 0 }));
  }
  const pos = e => ({ x: e.cx + .5 + e.dx * e.t, y: e.cy + .5 + e.dy * e.t });
  function reverse(e) { if (!(e.dx || e.dy)) return; e.cx = (e.cx + e.dx + COLS) % COLS; e.cy += e.dy; e.dx = -e.dx; e.dy = -e.dy; e.t = 1 - e.t; }

  function advance(e, dt, decide, onArrive) {
    if (!(e.dx || e.dy)) { decide(e); if (!(e.dx || e.dy)) return; }
    e.t += e.speed * dt;
    let guard = 0;
    while (e.t >= 1 && guard++ < 4) {
      e.t -= 1;
      e.cx = (e.cx + e.dx + COLS) % COLS; e.cy += e.dy;
      if (onArrive) onArrive(e);
      decide(e);
      if (!(e.dx || e.dy)) { e.t = 0; break; }
    }
  }

  function decidePac(p) {
    if (p.want && open(p.cx + p.want[0], p.cy + p.want[1], false)) { p.dx = p.want[0]; p.dy = p.want[1]; }
    else if ((p.dx || p.dy) && !open(p.cx + p.dx, p.cy + p.dy, false)) { p.dx = 0; p.dy = 0; }
    if (p.dx || p.dy) p.face = Math.atan2(p.dy, p.dx);
  }
  // a turn pressed just after a junction still counts: snap back to the centre of that cell and turn (small corner-cutting window)
  function cornerCut(p) {
    if (!p.want || !(p.dx || p.dy)) return;
    const w = p.want;
    if (w[0] === p.dx && w[1] === p.dy) return;
    if (w[0] === -p.dx && w[1] === -p.dy) return;
    if (p.t > 0.34 || p.t <= 0) return;
    if (open(p.cx + w[0], p.cy + w[1], false)) { p.dx = w[0]; p.dy = w[1]; p.t = 0; p.face = Math.atan2(p.dy, p.dx); }
  }
  function eatAt(p) {
    const c = grid[p.cy][p.cx];
    if (c === '.') { grid[p.cy][p.cx] = ' '; S.score += 10; S.beans--; S.collected++; S.fx.push({ x: p.cx + .5, y: p.cy + .5, t: 0 }); }
    else if (c === 'o') { grid[p.cy][p.cx] = ' '; S.score += 50; S.beans--; S.collected += 5; fright(); }
    else return;
    hud();
    if (S.beans <= 0) finish('won');
  }
  function fright() {
    S.frightT = FRIGHT_TIME; S.chain = 200;
    // every ghost that is not just eyes gets scared, also the ones still dozing in the house or on their way out
    ghosts.forEach(g => { if (g.mode === 'eyes') return; if (g.mode === 'roam' && !g.fright) reverse(g); g.fright = true; });
  }

  function decideGhost(g) {
    if (g.mode === 'house') { g.dx = 0; g.dy = 0; return; }
    if (g.mode === 'leave' && g.cx === L.exit[0] && g.cy === L.exit[1]) g.mode = 'roam';
    if (g.mode === 'eyes' && g.cx === L.house[0] && g.cy === L.house[1]) { g.mode = 'leave'; g.fright = false; g.dx = 0; g.dy = 0; g.t = 0; }
    const door = g.mode === 'leave' || g.mode === 'eyes';
    const moving = !!(g.dx || g.dy);
    let cand = [];
    for (const d of ORDER) {
      if (moving && d[0] === -g.dx && d[1] === -g.dy) continue;
      if (open(g.cx + d[0], g.cy + d[1], door)) cand.push(d);
    }
    if (!cand.length && moving && open(g.cx - g.dx, g.cy - g.dy, door)) cand.push([-g.dx, -g.dy]);
    if (!cand.length) { g.dx = 0; g.dy = 0; return; }
    let pick = null;
    if (g.mode === 'roam' && (g.fright || (g.id === 3 && Math.random() < 0.45))) pick = cand[Math.floor(Math.random() * cand.length)];
    else {
      let tx, ty;
      if (g.mode === 'leave') { tx = L.exit[0]; ty = L.exit[1]; }
      else if (g.mode === 'eyes') { tx = L.house[0]; ty = L.house[1]; }
      else if (S.mode === 'scatter') { tx = CORNERS[g.id][0]; ty = CORNERS[g.id][1]; }
      else {
        tx = pac.cx; ty = pac.cy;
        const fx = Math.round(Math.cos(pac.face)), fy = Math.round(Math.sin(pac.face));
        if (g.id === 1) { tx += 4 * fx; ty += 4 * fy; }
        if (g.id === 2 && Math.hypot(g.cx - pac.cx, g.cy - pac.cy) < 7) { tx = CORNERS[2][0]; ty = CORNERS[2][1]; }
      }
      let best = Infinity;
      for (const d of cand) {
        let nx = g.cx + d[0]; const ny = g.cy + d[1];
        nx = (nx + COLS) % COLS;
        const dd = (nx - tx) * (nx - tx) + (ny - ty) * (ny - ty);
        if (dd < best) { best = dd; pick = d; }
      }
    }
    g.dx = pick[0]; g.dy = pick[1];
  }

  // ---- the game loop ----
  function update(dt) {
    S.time += dt;
    if (S.spawnT < 5) S.spawnT += dt;
    for (let i = S.fx.length - 1; i >= 0; i--) { S.fx[i].t += dt; if (S.fx[i].t > .4) S.fx.splice(i, 1); }
    if (S.state === 'playing' && beanCells.length) {
      if (S.shine) { S.shine.t += dt; if (S.shine.t > .7) S.shine = null; }
      else { S.shineT -= dt; if (S.shineT <= 0) { const k = beanCells[Math.floor(Math.random() * beanCells.length)]; if (grid[(k / COLS) | 0][k % COLS] === '.') S.shine = { k, t: 0 }; S.shineT = .9 + Math.random() * .9; } }
    }
    for (let i = S.popups.length - 1; i >= 0; i--) { S.popups[i].t -= dt; if (S.popups[i].t <= 0) S.popups.splice(i, 1); }
    if (S.state === 'ready') { S.readyT -= dt; if (S.readyT <= 0) S.state = 'playing'; return; }
    if (S.state === 'dying') { S.deadT -= dt; if (S.deadT <= 0) afterDeath(); return; }
    if (S.state !== 'playing') return;
    if (S.frightT > 0) { S.frightT -= dt; if (S.frightT <= 0) { S.frightT = 0; ghosts.forEach(g => { g.fright = false; }); } }
    else {
      S.modeT += dt;
      if (S.modeT >= (S.mode === 'scatter' ? 6 : 18)) { S.modeT = 0; S.mode = S.mode === 'scatter' ? 'chase' : 'scatter'; ghosts.forEach(g => { if (g.mode === 'roam') reverse(g); }); }
    }
    cornerCut(pac);
    advance(pac, dt, decidePac, eatAt);
    if (S.state !== 'playing') return;
    for (const g of ghosts) {
      if (g.mode === 'house') { g.wait -= dt; if (g.wait <= 0) g.mode = 'leave'; }
      if (g.mode === 'eyes') { g.eyesT += dt; if (g.eyesT > 9) { g.cx = L.house[0]; g.cy = L.house[1]; g.dx = 0; g.dy = 0; g.t = 0; g.eyesT = 0; } }
      g.speed = g.mode === 'eyes' ? SPEED.eyes : g.mode === 'leave' ? SPEED.leave : g.fright ? SPEED.fright : SPEED.roam;
      advance(g, dt, decideGhost, null);
    }
    collide();
  }
  function collide() {
    const p = pos(pac);
    for (const g of ghosts) {
      if (g.mode === 'house' || g.mode === 'eyes') continue;
      const q = pos(g);
      if (Math.hypot(p.x - q.x, p.y - q.y) >= 0.6) continue;
      if (g.fright) {
        g.fright = false; g.mode = 'eyes'; g.eyesT = 0;
        S.score += S.chain; S.popups.push({ x: q.x, y: q.y, text: '+' + S.chain, t: 0.9 }); S.chain = Math.min(S.chain * 2, 1600);
        hud();
      } else { die(); return; }
    }
  }
  function die() {
    S.state = 'dying'; S.deadT = 1.2; S.lives--; hud();
    say('Caught by ' + (S.lives > 0 ? 'burnout. ' + S.lives + (S.lives === 1 ? ' life' : ' lives') + ' left.' : 'burnout.'));
  }
  function afterDeath() {
    if (S.lives <= 0) { finish('over'); return; }
    pac = makePac(); ghosts = makeGhosts(); S.frightT = 0; S.mode = 'scatter'; S.modeT = 0;
    S.state = 'ready'; S.readyT = S.readyTotal = 1.4;
  }
  // the running total of beans, kept on this device and (when the counter is set up) shared by every visitor
  let myTotal = 0;
  try { myTotal = parseInt(localStorage.getItem(TOTAL_KEY), 10) || 0; } catch (e) { myTotal = 0; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  // adds this round's beans to the shared total (or just reads the total when nothing was collected)
  function share(n) {
    if (!window.fetch || !/^https?:$/.test(location.protocol)) return Promise.resolve(null);
    const opts = n > 0 ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ beans: n }), keepalive: true } : { method: 'GET' };
    return fetch(API, opts).then(r => r.ok ? r.json() : null).then(j => (j && typeof j.total === 'number') ? j.total : null).catch(() => null);
  }
  function finish(kind) {
    S.state = kind; S.ended = kind;
    if (S.score > S.best) { S.best = S.score; try { localStorage.setItem(BEST_KEY, String(S.best)); } catch (e) { /* private mode */ } }
    myTotal += S.collected;
    try { localStorage.setItem(TOTAL_KEY, String(myTotal)); } catch (e) { /* private mode */ }
    hud();
    const title = kind === 'won' ? 'The designer is fueled! \u2615' : 'Burnout won this round \uD83D\uDC7B';
    const text = S.collected ? (kind === 'won' ? 'Every bean collected. ' : '') + 'You collected ' + plural(S.collected, 'coffee bean') + ' for me this round.' : 'No coffee collected this time. The ghosts were quicker.';
    showOverlay(title, text, 'Play again');
    ovTotal.textContent = 'Adding up everyone\u2019s coffee\u2026';
    ovTotal.hidden = false;
    const round = S.collected;
    share(round).then(total => {
      if (S.state !== kind) return;                          // a new round was started meanwhile
      if (total != null) ovTotal.textContent = 'Together, visitors have collected ' + total.toLocaleString() + ' coffee beans for me \u2615';
      else if (myTotal > round) ovTotal.textContent = 'Across all your rounds, you have collected ' + plural(myTotal, 'coffee bean') + ' for me \u2615';
      else ovTotal.hidden = true;                          // first round and no shared counter: it would only repeat the line above
    });
    say(kind === 'won' ? 'You fueled the designer. ' + plural(S.collected, 'bean') + ' collected.' : 'Game over. ' + plural(S.collected, 'bean') + ' collected.');
  }

  function start() {
    chooseLayout(true);
    parse();
    S.spawnT = 0; S.shine = null; S.fx = []; S.score = 0; S.collected = 0; S.lives = START_LIVES; S.mode = 'scatter'; S.modeT = 0; S.frightT = 0; S.chain = 200; S.popups = []; S.time = 0;
    pac = makePac(); ghosts = makeGhosts();
    S.state = 'ready'; S.readyT = S.readyTotal = 1.5;
    hideOverlay(); hud(); drawMaze(); schedule(); say('Game started.');
  }
  function pause() {
    if (S.state !== 'playing' && S.state !== 'ready') return;
    S.prev = S.state; S.state = 'paused';
    showOverlay('Paused', 'Take a sip. Your beans are safe. Press space to carry on.', 'Resume');
    draw();
  }
  function resume() { if (S.state !== 'paused') return; S.state = S.prev; hideOverlay(); schedule(); }

  // ---- the page around the canvas ----
  function say(t) { if (elLive) elLive.textContent = t; }
  function hud() {
    elScore.textContent = S.score; elBest.textContent = S.best;
    elBest.parentElement.style.visibility = S.best > 0 ? '' : 'hidden';   // no best score until someone has played a round
    elLives.textContent = '\u2665'.repeat(Math.max(0, S.lives)) || '\u2013';
    elLives.setAttribute('aria-label', S.lives + ' lives');
    elBeans.textContent = S.beans;
  }
  function showOverlay(title, text, btn) {
    ovTitle.textContent = title; ovText.textContent = text; ovBtn.textContent = btn;
    ovTotal.hidden = true;
    overlay.hidden = false; overlay.removeAttribute('aria-hidden');
    stage.classList.remove('is-live'); hideTip();
  }
  function showIntro() {
    showOverlay(HEADLINE, (matchMedia('(pointer: coarse)').matches ? 'Put a thumb or finger on the board and push in the direction you want to go.' : 'Arrow keys or WASD to move, space to pause.'), 'Fuel the Designer');
  }
  function hideOverlay() { overlay.hidden = true; overlay.setAttribute('aria-hidden', 'true'); stage.classList.add('is-live'); showTip(); }   // while a round is live, a finger on the board steers (and does not scroll the page)
  ovBtn.addEventListener('click', () => { if (performance.now() - lastSpace < 350) return; if (S.state === 'paused') resume(); else start(); });

  function setWant(d) {
    if (!pac) return;
    pac.want = d;
    if ((pac.dx || pac.dy) && d[0] === -pac.dx && d[1] === -pac.dy) reverse(pac);
  }
  const KEYS = { ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowRight: [1, 0], w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0], W: [0, -1], A: [-1, 0], S: [0, 1], D: [1, 0] };
  let lastSpace = 0;
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (document.querySelector('.tw-modal:not([hidden]), .resume-modal:not([hidden])')) return;
    if (e.key === ' ' || e.code === 'Space') {
      // the space bar pauses and resumes while a round is on
      if (S.state === 'paused') { lastSpace = performance.now(); resume(); e.preventDefault(); }
      else if (S.state === 'playing' || S.state === 'ready' || S.state === 'dying') { lastSpace = performance.now(); pause(); e.preventDefault(); }
      return;
    }
    if (S.state !== 'playing' && S.state !== 'ready' && S.state !== 'dying') return;
    const d = KEYS[e.key];
    if (d) { setWant(d); e.preventDefault(); return; }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') pause();
  });
  // a small tooltip for touch screens: shows how to play until the first push of the finger (or for 7 seconds)
  const coarse = matchMedia('(pointer: coarse)').matches;
  let tip = null, hand = null, tipDone = false, tipTimer = 0;
  if (coarse) {
    tip = document.createElement('div'); tip.className = 'game__tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
    tip.innerHTML = '<span class="game__tip-text">Push the character with your finger</span>';
    stage.appendChild(tip);
    hand = document.createElement('div'); hand.className = 'game__hand'; hand.hidden = true; hand.setAttribute('aria-hidden', 'true');
    hand.innerHTML = '<img src="assets/game/hand.webp?v=1" width="84" height="98" alt="" decoding="async"><i></i>';
    stage.appendChild(hand);
  }
  // the translucent hand starts on the character and pushes it the way it can actually go
  function placeHand() {
    if (!hand || !pac) return;
    const open = (x, y) => grid[y] && grid[y][x] && grid[y][x] !== '#' && grid[y][x] !== '-';
    const cx = pac.cx, cy = pac.cy;
    const dirs = [[1, 0], [-1, 0], [0, -1], [0, 1]], d = dirs.find(v => open(cx + v[0], cy + v[1])) || [1, 0];
    const q = pos(pac), w = canvas.clientWidth, h = canvas.clientHeight, dist = Math.min(64, w * .17);
    hand.style.left = (canvas.offsetLeft + q.x / COLS * w) + 'px'; hand.style.top = (canvas.offsetTop + q.y / ROWS * h) + 'px';
    hand.style.setProperty('--dx', (d[0] * dist) + 'px'); hand.style.setProperty('--dy', (d[1] * dist) + 'px');
  }
  function showTip() { if (!tip || tipDone) return; placeHand(); tip.hidden = false; hand.hidden = false; clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 8000); }
  function hideTip(done) { if (!tip) return; tip.hidden = true; hand.hidden = true; clearTimeout(tipTimer); if (done === true) tipDone = true; }
  // touch: put a finger anywhere on the board and push it the way the character should go (no on-screen buttons)
  let sx = 0, sy = 0, steering = false, tid = null;
  const live = () => S.state === 'playing' || S.state === 'ready' || S.state === 'dying';
  stage.addEventListener('touchstart', e => {
    if (!live() || e.target.closest('button')) return;
    const t = e.changedTouches[0]; tid = t.identifier; sx = t.clientX; sy = t.clientY; steering = true;
  }, { passive: true });
  stage.addEventListener('touchmove', e => {
    if (!steering) return;
    const t = [...e.touches].find(x => x.identifier === tid); if (!t) return;
    if (e.cancelable) e.preventDefault();
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
    setWant(Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1]); hideTip(true);
    sx = t.clientX; sy = t.clientY;   // keep pushing the same finger in a new direction to turn
  }, { passive: false });
  const stopSteer = () => { steering = false; tid = null; };
  stage.addEventListener('touchend', stopSteer); stage.addEventListener('touchcancel', stopSteer);
  // pause when the board is off screen or the tab is hidden
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (!es[0].isIntersecting) pause(); }, { threshold: 0.15 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---- drawing ----
  let U = 28, Ux = 28, Uy = 28, dpr = 1;   // Ux / Uy: pixels per maze cell across / down (the wide board is stretched to the page width, so Ux can be bigger than Uy)
  const mazeCanvas = document.createElement('canvas');
  function innerWidth_() {
    const cs = getComputedStyle(stage);
    return Math.max(0, stage.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0));
  }
  // the wide maze needs room; on narrow screens the tall one is used. Changing layout mid-round starts over.
  function chooseLayout(force) {
    const w = innerWidth_() || 1000;
    const name = w >= WIDE_MIN ? 'wide' : 'tall';
    if (!force && name === S.layout) return false;
    setLayout(name);
    return true;
  }
  function fit() {
    if (chooseLayout(false)) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      parse(); pac = makePac(); ghosts = makeGhosts(); S.state = 'idle'; hud(); showIntro();
    }
    const full = innerWidth_() || 532;
    let cssW = Math.min(full, S.layout === 'wide' ? 1180 : 532), cssH = cssW * ROWS / COLS;
    if (S.layout === 'wide') {
      // the "I hope you had fun looking through my work." line must always be visible when you scroll to the end of the page.
      // The board keeps square cells (same speed everywhere), so when the screen is short it gets narrower instead of being squashed.
      const cs = getComputedStyle(stage), pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const el = q => { const e = document.querySelector(q); return e ? e.getBoundingClientRect().height : 0; };
      const nav = el('.nav') || 74;
      const ct = document.getElementById('contact'), tt = document.querySelector('#contact .c-title');
      const fromTitle = ct && tt ? ct.getBoundingClientRect().bottom - tt.getBoundingClientRect().top + 14 : el('#contact');
      const room = innerHeight - nav - fromTitle - el('.game + .thanks') - pad + 2;
      if (cssH > room) { cssH = Math.max(90, room); cssW = cssH * COLS / ROWS; }
    }
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
    canvas.width = w; canvas.height = h; mazeCanvas.width = w; mazeCanvas.height = h;
    Ux = w / COLS; Uy = h / ROWS; U = Uy;
    drawMaze(); draw();
  }
  function drawMaze() {
    const m = mazeCanvas.getContext('2d');
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, mazeCanvas.width, mazeCanvas.height);
    const X = v => v * Ux, Y = v => v * Uy;      // drawn in pixels so the lines keep one even thickness on the stretched board
    m.lineCap = 'round'; m.lineJoin = 'round';
    m.beginPath();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (grid[y][x] !== '#') continue;
      if (y > 0 && !isWall(x, y - 1)) { m.moveTo(X(x), Y(y)); m.lineTo(X(x + 1), Y(y)); }
      if (y < ROWS - 1 && !isWall(x, y + 1)) { m.moveTo(X(x), Y(y + 1)); m.lineTo(X(x + 1), Y(y + 1)); }
      if (x > 0 && !isWall(x - 1, y)) { m.moveTo(X(x), Y(y)); m.lineTo(X(x), Y(y + 1)); }
      if (x < COLS - 1 && !isWall(x + 1, y)) { m.moveTo(X(x + 1), Y(y)); m.lineTo(X(x + 1), Y(y + 1)); }
    }
    // purple outlines with a soft glow, on the light board
    m.save(); m.shadowColor = 'rgba(138, 108, 255, .4)'; m.shadowBlur = U * .3;
    m.strokeStyle = '#8A72F5'; m.lineWidth = U * .075; m.stroke(); m.restore();
    m.save(); m.shadowColor = 'rgba(242, 113, 28, .5)'; m.shadowBlur = U * .3; m.strokeStyle = '#F2711C'; m.lineWidth = U * .12; m.beginPath(); m.moveTo(X(L.door[0]), Y(L.door[1])); m.lineTo(X(L.door[2]), Y(L.door[3])); m.stroke(); m.restore();
  }
  // the coffee beans are a sprite sheet too: idle, pick-up burst, shine, spawn and fade (rows 0..4)
  const BEAN = { img: new Image(), ok: false, size: 1.05, cell: 120 };
  BEAN.img.onload = () => { BEAN.ok = true; draw(); };
  BEAN.img.src = 'assets/game/bean.webp';
  let beanDelay = [], beanCells = [];
  function beanSprite(x, y) {
    const k = y * COLS + x;
    let row = 0, col = 0;
    const st = S.spawnT - (beanDelay[k] || 0);
    if (st < 0) return;                                       // not appeared yet
    if (st < .5) { row = 3; col = Math.min(6, Math.floor(st / .5 * 7)); }
    else if (S.shine && S.shine.k === k) { row = 2; col = Math.min(6, Math.floor(S.shine.t / .7 * 7)); }
    const c = BEAN.cell, z = BEAN.size;
    ctx.drawImage(BEAN.img, col * c, row * c, c, c, x + .5 - z / 2, y + .5 - z / 2, z, z);
  }
  function beanBursts() {
    const c = BEAN.cell, z = BEAN.size;
    S.fx.forEach(f => {
      const col = Math.min(6, Math.floor(f.t / .4 * 7));
      ctx.save(); ctx.globalAlpha = f.t > .28 ? Math.max(0, 1 - (f.t - .28) / .12) : 1;
      ctx.drawImage(BEAN.img, col * c, c, c, c, f.x - z / 2, f.y - z / 2, z, z);
      ctx.restore();
    });
  }
  function drawBean(x, y) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.6);
    ctx.fillStyle = '#8B5E3C'; ctx.beginPath(); ctx.ellipse(0, 0, .17, .115, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#F2E4D3'; ctx.lineWidth = .028; ctx.beginPath(); ctx.moveTo(-.13, .01); ctx.quadraticCurveTo(0, -.07, .13, -.01); ctx.stroke();
    ctx.restore();
  }
  function drawCup(x, y, time) {
    const k = 1 + .09 * Math.sin(time * 6);
    ctx.save(); ctx.translate(x, y + .03); ctx.scale(k, k);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5c5854'; ctx.lineWidth = .05; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-.24, -.12); ctx.lineTo(.2, -.12); ctx.lineTo(.17, .16); ctx.quadraticCurveTo(0, .24, -.21, .16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(.24, 0, .09, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = '#F2711C'; ctx.fillRect(-.22, -.03, .4, .07);
    ctx.strokeStyle = '#8A8F98'; ctx.lineWidth = .035; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-.1, -.19); ctx.quadraticCurveTo(-.17, -.26, -.1, -.33); ctx.moveTo(.06, -.19); ctx.quadraticCurveTo(-.01, -.26, .06, -.33); ctx.stroke();
    ctx.restore();
  }
  // the designer is a pixel sprite sheet: 8-frame walk cycles for right, left, up and down, then the 8 frames of the defeat
  const SPRITE = { img: new Image(), ok: false, cell: 120, size: 1.9 };
  SPRITE.img.onload = () => { SPRITE.ok = true; draw(); };
  SPRITE.img.src = 'assets/game/pac-sprites.webp';
  function drawPac(time) {
    const p = pos(pac);
    if (SPRITE.ok) {
      let row, col;
      if (S.state === 'dying') { row = 4; col = Math.min(7, Math.floor((1 - Math.max(0, S.deadT) / 1.2) * 8)); }
      else {
        const f = pac.face;
        row = Math.abs(f) <= Math.PI / 4 ? 0 : Math.abs(f) >= Math.PI * 3 / 4 ? 1 : f < 0 ? 2 : 3;
        col = (pac.dx || pac.dy) ? Math.floor(time * 14) % 8 : 0;
      }
      const c = SPRITE.cell;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(SPRITE.img, col * c, row * c, c, c, p.x - SPRITE.size / 2, p.y - SPRITE.size / 2, SPRITE.size, SPRITE.size);
      return;
    }
    const r = .45;
    const moving = pac.dx || pac.dy;
    let open = (.1 + .32 * Math.abs(Math.sin(time * 13))) * (moving ? 1 : .55);
    let rad = r;
    if (S.state === 'dying') { const k = 1 - Math.max(0, S.deadT) / 1.2; open = .2 + Math.PI * .8 * k; rad = r * (1 - .25 * k); }
    ctx.fillStyle = '#F2711C';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, rad, pac.face + open, pac.face + Math.PI * 2 - open); ctx.closePath(); ctx.fill();
  }
  // Three of the ghosts are pixel sprite sheets: Scope Creep (pink), Client Revisions (orange) and Writer\u2019s Block (purple).
  // Rows: right, left, frightened, defeated (and a sleepy row for the orange one while it waits in the ghost house).
  const GHOST_SPRITES = {
    1: { src: 'assets/game/ghost-pink.webp', cols: 8, size: 1.42, rows: { right: 0, left: 1, fright: 2, eyes: 3 } },
    2: { src: 'assets/game/ghost-orange.webp', cols: 7, size: 1.84, rows: { right: 0, left: 1, sleep: 2, fright: 3, eyes: 4 } },
    3: { src: 'assets/game/ghost-purple.webp', cols: 8, size: 1.76, rows: { right: 0, left: 1, sleep: 2, fright: 3, eyes: 4 }, eyesSeq: [0, 1, 2, 3, 5, 6, 7] }
  };
  Object.keys(GHOST_SPRITES).forEach(k => {
    const sp = GHOST_SPRITES[k]; sp.img = new Image(); sp.ok = false;
    sp.img.onload = () => { sp.ok = true; draw(); };
    sp.img.src = sp.src;
  });
  const CELL_PX = 120;
  function drawGhostSprite(g, sp, time) {   // sp may be swapped for the shared scared look
    const q = pos(g);
    const y = q.y + (g.mode === 'house' && !sp.rows.sleep ? Math.sin(time * 5 + g.id) * .07 : 0);
    if (g.dx) g.fx = g.dx;
    let row, col, alpha = 1;
    if (g.mode === 'eyes') {
      row = sp.rows.eyes;
      const seq = sp.eyesSeq || Array.from({ length: sp.cols }, (_, i) => i);
      col = seq[Math.min(seq.length - 1, Math.floor(g.eyesT * seq.length / 1.5))];
    }
    else if (g.fright) {
      // every ghost turns the same scared blue, so they all clearly read as frightened
      const fs = GHOST_SPRITES[1].ok ? GHOST_SPRITES[1] : sp;
      sp = fs; row = fs.rows.fright; col = Math.floor(time * 10) % fs.cols;
      if (S.frightT < 2.2 && Math.floor(time * 5) % 2 === 0) alpha = .5;   // blinks when the scare is about to end
    } else if (g.mode === 'house' && sp.rows.sleep != null) { row = sp.rows.sleep; col = Math.floor(time * 2.5) % sp.cols; }   // dozing until it is let out
    else { row = (g.fx || 1) > 0 ? sp.rows.right : sp.rows.left; col = Math.floor(time * 8 + g.id) % sp.cols; }
    const z = sp.size;
    ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sp.img, col * CELL_PX, row * CELL_PX, CELL_PX, CELL_PX, q.x - z / 2, y - z / 2, z, z);
    if (g.fright && g.mode !== 'eyes') {      // the same scared, wobbly mouth on every ghost
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = .06; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const mx = q.x, my = y + .2 + Math.sin(time * 30 + g.id) * .01;
      ctx.beginPath(); ctx.moveTo(mx - .24, my);
      for (let i = 0; i < 4; i++) ctx.lineTo(mx - .24 + (i + 1) * .12, my + (i % 2 ? 0 : -.075));
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawGhost(g, time) {
    const sp = GHOST_SPRITES[g.id];
    if (sp && sp.ok) { drawGhostSprite(g, sp, time); return; }
    const q = pos(g), r = .44;
    const x = q.x, y = q.y + (g.mode === 'house' ? Math.sin(time * 5 + g.id) * .07 : 0);
    if (g.mode !== 'eyes') {
      const flash = g.fright && S.frightT < 2.2 && Math.floor(time * 5) % 2 === 0;
      ctx.fillStyle = g.fright ? (flash ? '#FFFFFF' : '#8FB0F5') : g.color;
      ctx.strokeStyle = '#5c5854'; ctx.lineWidth = .03; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.arc(x, y - .03, r, Math.PI, 0); ctx.lineTo(x + r, y + r);
      const n = 4, w = 2 * r / n;
      for (let i = 0; i < n; i++) { ctx.lineTo(x + r - (i + .5) * w, y + r - .16); ctx.lineTo(x + r - (i + 1) * w, y + r); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (g.fright && g.mode !== 'eyes') {
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(x - .14, y - .08, .05, 0, Math.PI * 2); ctx.arc(x + .14, y - .08, .05, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#141414'; ctx.lineWidth = .04; ctx.beginPath(); ctx.moveTo(x - .22, y + .16);
      for (let i = 0; i < 4; i++) ctx.lineTo(x - .22 + (i + 1) * .11, y + (i % 2 ? .16 : .08)); ctx.stroke();
    } else {
      const ox = Math.sign(g.dx) * .05, oy = Math.sign(g.dy) * .05;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - .16, y - .08, .13, 0, Math.PI * 2); ctx.arc(x + .16, y - .08, .13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(x - .16 + ox, y - .08 + oy, .065, 0, Math.PI * 2); ctx.arc(x + .16 + ox, y - .08 + oy, .065, 0, Math.PI * 2); ctx.fill();
    }
  }
  // everything that moves or sits on a cell is drawn round and undistorted, even when the board is stretched wider than it is tall
  function uni(cx, cy, fn) { ctx.save(); ctx.translate(cx, cy); ctx.scale(Uy / Ux, 1); ctx.translate(-cx, -cy); fn(); ctx.restore(); }
  function draw() {
    const time = S.time;
    ctx.setTransform(Ux, 0, 0, Uy, 0, 0);
    ctx.clearRect(0, 0, COLS, ROWS);
    ctx.drawImage(mazeCanvas, 0, 0, COLS, ROWS);
    if (!pac) return;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      if (c === '.') uni(x + .5, y + .5, () => { if (BEAN.ok) beanSprite(x, y); else drawBean(x + .5, y + .5); }); else if (c === 'o') uni(x + .5, y + .5, () => drawCup(x + .5, y + .5, time));
    }
    // no pick-up animation: a bean is gone the instant it is eaten
    ghosts.forEach(g => { const q = pos(g); uni(q.x, q.y, () => drawGhost(g, time)); });
    { const q = pos(pac); uni(q.x, q.y, () => drawPac(time)); }
    S.popups.forEach(p => {
      ctx.save(); ctx.translate(p.x, p.y - (.9 - p.t) * .5); ctx.scale(Uy / Ux, 1); ctx.scale(.04, .04);
      ctx.font = "700 15px 'Montserrat Alternates', sans-serif"; ctx.textAlign = 'center'; ctx.fillStyle = '#141414'; ctx.fillText(p.text, 0, 0); ctx.restore();
    });
    if (S.state === 'ready') {
      // "READY!" in the game's colours: a purple maze-coloured pill with yellow Pac-Man letters, popping in at the exact centre of the board
      const total = S.readyTotal || 1.4, e = Math.max(0, total - S.readyT);
      const k = e < .22 ? 1.12 - .12 * Math.pow(1 - e / .22, 2) - .5 * Math.pow(1 - e / .22, 2) : 1;
      const al = Math.min(1, e / .12) * Math.min(1, Math.max(0, S.readyT) / .18 + .0001);
      ctx.save(); ctx.globalAlpha = al; ctx.translate(COLS / 2, ROWS / 2); ctx.scale(Uy / Ux, 1); ctx.scale(.045 * k, .045 * k);
      ctx.font = "700 24px 'Montserrat Alternates', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      try { ctx.letterSpacing = '3px'; } catch (er) { /* older browsers */ }
      const tw = ctx.measureText('READY!').width, pw = tw + 44, ph = 46;
      ctx.fillStyle = '#8A72F5'; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); else ctx.rect(-pw / 2, -ph / 2, pw, ph);
      ctx.fill();
      ctx.fillStyle = '#FFD93B'; ctx.fillText('READY!', 1.5, 1);
      ctx.restore();
    }
  }
  let raf = 0, last = 0;
  function loop(now) {
    raf = 0;
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    update(dt); draw();
    if (S.state === 'ready' || S.state === 'playing' || S.state === 'dying') raf = requestAnimationFrame(loop);
  }
  function schedule() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  // ---- go ----
  try { S.best = parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { S.best = 0; }
  chooseLayout(true); parse(); pac = makePac(); ghosts = makeGhosts(); hud();
  showIntro();
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(fit); ro.observe(stage); const ct = document.getElementById('contact'); if (ct) ro.observe(ct); }
  addEventListener('resize', fit);      // the board's height follows the screen's height too
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
  window.__game = { S, ghosts: () => ghosts, fright, step: dt => { update(dt); }, start, setWant, draw, snapshot: () => ({ state: S.state, score: S.score, lives: S.lives, beans: S.beans, frightT: S.frightT, pac: { cx: pac.cx, cy: pac.cy, dx: pac.dx, dy: pac.dy, t: pac.t }, ghosts: ghosts.map(g => ({ id: g.id, cx: g.cx, cy: g.cy, dx: g.dx, dy: g.dy, mode: g.mode, fright: g.fright })), grid: grid.map(r => r.join('')) }) };
})();

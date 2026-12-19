// About my process: the plastic sleeve. Hover lifts it over the notebook, click opens it and the three notes
// spread out on it in a new random arrangement each time; clicking the sleeve again, anywhere else, or pressing Esc puts them back.
(function () {
  const pouch = document.getElementById('pouch');
  if (!pouch) return;
  const all = [...pouch.querySelectorAll('.pouch__note')];
  const notes = all.filter(n => !n.classList.contains('pouch__note--hint'));
  const hint = pouch.querySelector('.pouch__note--hint');
  const rnd = (a, b) => a + Math.random() * (b - a);

  function arrange() {
    // the three notes take three vertical slots on the sleeve (shuffled), each nudged and tilted a little (the sleeve itself sits at about -25deg)
    const slots = [9, 32, 55].sort(() => Math.random() - .5);
    notes.forEach((n, i) => {
      n.style.setProperty('--w', rnd(64, 72).toFixed(1) + '%');
      n.style.setProperty('--x', rnd(12, 24).toFixed(1) + '%');
      n.style.setProperty('--y', (slots[i] + rnd(-2, 2)).toFixed(1) + '%');
      n.style.setProperty('--r', rnd(-16, -3).toFixed(1) + 'deg');
      n.style.setProperty('--r0', rnd(-30, -10).toFixed(1) + 'deg');
      n.style.setProperty('--d', (i * 0.09).toFixed(2) + 's');
    });
    // the small "click again to close" scrap sits apart from the others, lower down, and comes out last
    if (hint) {
      hint.style.setProperty('--w', rnd(40, 46).toFixed(1) + '%');
      hint.style.setProperty('--x', rnd(34, 50).toFixed(1) + '%');
      hint.style.setProperty('--y', rnd(80, 84).toFixed(1) + '%');
      hint.style.setProperty('--r', rnd(-14, -6).toFixed(1) + 'deg');
      hint.style.setProperty('--r0', rnd(-24, -14).toFixed(1) + 'deg');
      hint.style.setProperty('--d', '0.36s');
    }
  }
  function open() {
    if (pouch.classList.contains('is-open')) return;
    arrange();
    pouch.classList.add('is-open'); pouch.setAttribute('aria-expanded', 'true');
    pouch.setAttribute('aria-label', '3 things I strongly believe in');
  }
  function close() {
    if (!pouch.classList.contains('is-open')) return;
    pouch.classList.remove('is-open'); pouch.setAttribute('aria-expanded', 'false');
    pouch.setAttribute('aria-label', '3 things I strongly believe in. Open the sleeve to read them.');
  }

  const cinema = () => !!pouch.closest('.is-cinema');          // on small screens the scroll drives the sleeve (see below)
  pouch.addEventListener('click', e => { e.stopPropagation(); if (cinema()) return; pouch.classList.contains('is-open') ? close() : open(); });   // click the sleeve: opens it, click it again: closes it
  pouch.addEventListener('keydown', e => { if (cinema()) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pouch.classList.contains('is-open') ? close() : open(); } });
  document.addEventListener('click', e => { if (!cinema() && !pouch.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !cinema()) close(); });
  window.__pouch = { open, close };
})();

// About my process on screens smaller than a laptop: the notebook is shown whole first, then the arrows (or a swipe, or the keyboard)
// move the "camera" to each part of it, so nothing needs pinch-zooming; the last step opens the sleeve. The page itself scrolls as normal.
(function () {
  const sec = document.getElementById('about'), scene = document.getElementById('about-scene');
  if (!sec || !scene) return;
  const board = sec.querySelector('.about-board');
  const mq = matchMedia('(max-width: 1179px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // where the camera looks, in scene pixels (the scene is 1166 x 700): centre x, centre y, width, height of the area to fit
  const K = [
    { x: 583, y: 350, w: 1166, h: 700 },   // 0 the whole notebook
    { x: 420, y: 140, w: 440, h: 270 },    // 1 "I break the problem down"
    { x: 420, y: 495, w: 430, h: 290 },    // 2 favourite part: sketching
    { x: 840, y: 240, w: 430, h: 340 },    // 3 ideas to life in Figma
    { x: 840, y: 515, w: 430, h: 250 },    // 4 the process, in the classroom
    { x: 583, y: 330, w: 560, h: 610 }     // 5 the sleeve opens: three things I believe in
  ];
  const N = K.length - 1;
  let vw = 0, vh = 0, cur = 0, on = false, dots = null, hint = null, prev = null, next = null, ui = null;
  const R = 76;   // room kept free at the bottom for the hint and the dots, so they never touch the notebook
  const fit = k => Math.min(vw / k.w, (vh - R) / k.h) * .97;
  function go(n, instant) {
    cur = Math.max(0, Math.min(N, n));
    const k = K[cur], s = fit(k);
    scene.style.transition = (instant || calm) ? 'none' : 'transform .75s cubic-bezier(.4,0,.2,1)';
    scene.style.transform = 'translate(' + (vw / 2 - k.x * s).toFixed(1) + 'px,' + ((vh - R) / 2 - k.y * s).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    if (window.__pouch) (cur === N ? window.__pouch.open : window.__pouch.close)();
    dots.forEach((d, j) => { d.classList.toggle('is-on', j === cur); d.setAttribute('aria-current', j === cur ? 'true' : 'false'); });
    prev.disabled = cur === 0; next.disabled = cur === N;
    hint.style.opacity = cur === 0 ? 1 : 0;
  }
  // the frame is only as tall as the tallest view needs (plus room for the dots), so there is no big empty space above the notebook on phones
  function measure() {
    vw = board.clientWidth;
    const need = Math.max(...K.map(k => k.h * vw / k.w)) * .97 + R + 8, avail = Math.max(300, innerHeight - (innerWidth <= 700 ? 92 : 74) - 24);
    board.style.height = Math.round(Math.min(avail, 760, Math.max(300, need))) + 'px';
    vh = board.clientHeight;
  }
  const onResize = () => { measure(); go(cur, true); };
  const onKey = e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } };
  let sx = null, sy = 0;
  const down = e => { sx = e.clientX; sy = e.clientY; };
  const up = e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1)); };
  function mk(tag, cls, label) { const b = document.createElement(tag); b.className = cls; if (label) b.setAttribute('aria-label', label); return b; }
  function enable() {
    if (on) return; on = true;
    sec.classList.add('is-cinema');
    ui = mk('div', 'about-ui');
    prev = mk('button', 'about-arrow about-arrow--prev', 'Previous part of the notebook'); prev.type = 'button';
    next = mk('button', 'about-arrow about-arrow--next', 'Next part of the notebook'); next.type = 'button';
    prev.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 4 6 10l6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    next.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M8 4l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    prev.addEventListener('click', () => go(cur - 1)); next.addEventListener('click', () => go(cur + 1));
    const wrap = mk('div', 'about-dots'); dots = [];
    K.forEach((_, j) => { const d = mk('button', 'about-dot', 'Go to part ' + (j + 1) + ' of ' + K.length); d.type = 'button'; d.addEventListener('click', () => go(j)); wrap.appendChild(d); dots.push(d); });
    hint = mk('p', 'about-hint'); hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'use the arrows to read the notebook';
    ui.append(prev, next, wrap, hint); board.appendChild(ui);
    board.tabIndex = 0; board.setAttribute('aria-label', 'Notebook: use the left and right arrow keys to move around');
    board.addEventListener('keydown', onKey); board.addEventListener('pointerdown', down); board.addEventListener('pointerup', up); board.addEventListener('pointercancel', () => { sx = null; });
    measure(); go(0, true);
    addEventListener('resize', onResize);
  }
  function disable() {
    if (!on) return; on = false;
    sec.classList.remove('is-cinema'); scene.style.transform = ''; scene.style.transition = ''; board.style.height = '';
    if (ui) ui.remove(); ui = null;
    board.removeAttribute('tabindex'); board.removeAttribute('aria-label');
    board.removeEventListener('keydown', onKey); board.removeEventListener('pointerdown', down); board.removeEventListener('pointerup', up);
    removeEventListener('resize', onResize);
    if (window.__pouch) window.__pouch.close();
  }
  const sync = () => (mq.matches ? enable() : disable());
  mq.addEventListener('change', sync); sync();
})();

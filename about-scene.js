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

// About my process on screens smaller than a laptop: the notebook is shown whole once, then scrolling zooms the "camera"
// onto each part of it (so nothing needs pinch-zooming), then the sleeve opens; after that the page scrolls on as normal.
(function () {
  const sec = document.getElementById('about'), scene = document.getElementById('about-scene');
  if (!sec || !scene) return;
  const board = sec.querySelector('.about-board'), head = sec.querySelector('.projects__header');
  const mq = matchMedia('(max-width: 1179px)');
  // where the camera looks, in scene pixels (the scene is 1166 x 700): centre x, centre y, width, height of the area to fit
  const K = [
    { x: 583, y: 350, w: 1166, h: 700 },   // 0 the whole notebook
    { x: 420, y: 140, w: 440, h: 270 },    // 1 "I break the problem down"
    { x: 420, y: 495, w: 430, h: 290 },    // 2 favourite part: sketching
    { x: 840, y: 240, w: 430, h: 340 },    // 3 ideas to life in Figma
    { x: 840, y: 515, w: 430, h: 250 },    // 4 the process, in the classroom
    { x: 583, y: 330, w: 560, h: 610 }     // 5 the sleeve opens: three things I believe in
  ];
  const N = K.length - 1, HOLD_END = .5;
  let vw = 0, vh = 0, seg = 0, on = false, raf = 0, dots = null, hint = null;
  const smooth = x => x * x * (3 - 2 * x), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const fit = k => Math.min(vw / k.w, vh / k.h) * .97;
  function measure() {
    vh = board.clientHeight; vw = board.clientWidth; seg = vh * .8;
    sec.style.height = (head.offsetHeight + vh + (N + HOLD_END) * seg) + 'px';
  }
  function update() {
    raf = 0;
    const top = sec.getBoundingClientRect().top, scrolled = -(top + head.offsetHeight - 74);
    const t = clamp(scrolled / seg, 0, N), i = Math.min(N - 1, Math.floor(t)), u = t - i;
    const e = smooth(clamp((u - .18) / .64, 0, 1));
    const a = K[i], b = K[i + 1], sa = fit(a), sb = fit(b);
    const s = sa * Math.pow(sb / sa, e), x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e;
    scene.style.transform = 'translate(' + (vw / 2 - x * s).toFixed(1) + 'px,' + (vh / 2 - y * s).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    if (window.__pouch) (t >= N - .3 ? window.__pouch.open : window.__pouch.close)();
    dots.forEach((d, k) => d.classList.toggle('is-on', k === Math.round(t)));
    hint.style.opacity = t < .15 ? 1 : 0;
  }
  const req = () => { if (!raf) raf = requestAnimationFrame(update); };
  function enable() {
    if (on) return; on = true;
    sec.classList.add('is-cinema');
    dots = []; const wrap = document.createElement('div'); wrap.className = 'about-dots'; wrap.setAttribute('aria-hidden', 'true');
    K.forEach(() => { const d = document.createElement('span'); wrap.appendChild(d); dots.push(d); }); board.appendChild(wrap);
    hint = document.createElement('p'); hint.className = 'about-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'scroll to read the notebook'; board.appendChild(hint);
    measure(); update();
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', onResize);
  }
  function disable() {
    if (!on) return; on = false;
    sec.classList.remove('is-cinema'); sec.style.height = ''; scene.style.transform = '';
    board.querySelectorAll('.about-dots, .about-hint').forEach(n => n.remove());
    removeEventListener('scroll', req); removeEventListener('resize', onResize);
    if (window.__pouch) window.__pouch.close();
  }
  function onResize() { measure(); req(); }
  const sync = () => (mq.matches ? enable() : disable());
  mq.addEventListener('change', sync); sync();
})();

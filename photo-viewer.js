// About my process: click a photo on the notebook to open it as a slideshow (laptops and wider, where the notebook photos lift on hover).
// Cross to close, arrows (or the keyboard: Left / Right / Esc) to move between the ten photos.
(function () {
  const layer = document.querySelector('.nb-layer');
  if (!layer) return;
  // the order follows the notebook: left page top to bottom, then the right page
  const PHOTOS = [
    { src: 'assets/about/photos/senior.webp',     alt: 'Notebook pages with notes on senior citizens and financial tools' },
    { src: 'assets/about/photos/cook.webp',       alt: 'Notebook pages with questions about cook-along videos' },
    { src: 'assets/about/photos/sketch-1.webp',   alt: 'Notebook sketch of a dashboard layout' },
    { src: 'assets/about/photos/notes.webp',      alt: 'Notebook notes from a meeting about inventory dashboards' },
    { src: 'assets/about/photos/sketch-2.webp',   alt: 'Notebook sketch of a two-column flow' },
    { src: 'assets/about/photos/mask.webp',       alt: 'Kirti working at a desk, wearing a mask' },
    { src: 'assets/about/photos/figma-1.webp',    alt: 'Figma screen with a sitemap and information architecture' },
    { src: 'assets/about/photos/figma-2.webp',    alt: 'Figma screen with a flow diagram and affinity mapping' },
    { src: 'assets/about/photos/final.webp',      alt: 'Presenting the final concept on a projector screen' },
    { src: 'assets/about/photos/whiteboard.webp', alt: 'Presenting wireframes on a whiteboard to a group' }
  ];
  const N = PHOTOS.length;
  const ICON = {
    close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    prev:  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next:  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  let box, img, count, closeBtn, prevBtn, nextBtn, cur = 0, isOpen = false, token = 0;

  function build() {
    box = document.createElement('div');
    box.className = 'pv'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photos from my process');
    box.innerHTML =
      '<button class="pv__btn pv__close" type="button" aria-label="Close the slideshow">' + ICON.close + '</button>' +
      '<button class="pv__btn pv__nav pv__prev" type="button" aria-label="Previous photo">' + ICON.prev + '</button>' +
      '<figure class="pv__fig"><img class="pv__img" alt=""></figure>' +
      '<button class="pv__btn pv__nav pv__next" type="button" aria-label="Next photo">' + ICON.next + '</button>' +
      '<p class="pv__count" aria-live="polite"></p>';
    document.body.appendChild(box);
    img = box.querySelector('.pv__img'); count = box.querySelector('.pv__count');
    closeBtn = box.querySelector('.pv__close'); prevBtn = box.querySelector('.pv__prev'); nextBtn = box.querySelector('.pv__next');
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => go(-1));
    nextBtn.addEventListener('click', () => go(1));
    box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('pv__fig')) close(); });   // click on the dark area closes it
  }
  function preload(i) { const im = new Image(); im.src = PHOTOS[(i + N) % N].src; }
  function show(i, instant) {
    cur = (i + N) % N; const my = ++token, p = PHOTOS[cur];
    count.textContent = (cur + 1) + ' / ' + N;
    img.classList.add('is-out');
    const swap = () => {
      if (my !== token) return;
      const next = new Image();
      next.onload = () => {
        if (my !== token) return;
        img.src = p.src; img.alt = p.alt;
        img.style.maxWidth = Math.min(innerWidth * 0.84, next.naturalWidth * 2) + 'px';   // small photos are not blown up more than twice
        img.style.maxHeight = Math.min(innerHeight * 0.8, next.naturalHeight * 2) + 'px';
        requestAnimationFrame(() => img.classList.remove('is-out'));
        preload(cur + 1); preload(cur - 1);
      };
      next.src = p.src;
    };
    instant ? swap() : setTimeout(swap, 140);
  }
  function go(d) { if (isOpen) show(cur + d); }
  function open(i) {
    if (!box) build();
    isOpen = true; box.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => box.classList.add('is-on'));
    show(i, true); closeBtn.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; box.classList.remove('is-on'); token++;
    setTimeout(() => { if (!isOpen) box.hidden = true; }, 200);
    document.documentElement.style.overflow = '';
  }
  addEventListener('keydown', e => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'Tab') {                              // keep the keyboard inside the slideshow
      const f = [closeBtn, prevBtn, nextBtn], k = f.indexOf(document.activeElement);
      e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  layer.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('[data-photo]') : null;
    if (t) open(+t.getAttribute('data-photo'));
  });
})();

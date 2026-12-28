/* the recordings are WebM; a browser that cannot play it gets the MP4 next to it */
function csVsrc(v) { var s = v.dataset.src; if (/\.webm$/.test(s) && !document.createElement("video").canPlayType('video/webm; codecs="vp9"')) s = s.replace(/\.webm$/, ".mp4"); return s; }
// Index: smooth-scroll to a section, highlight the section being read, phone sheet toggle
(function () {
  const links = [...document.querySelectorAll('#toc a')];
  const groups = links.map(a => document.querySelector(a.getAttribute('href')));
  const btn = document.getElementById('toc-btn'), toc = document.getElementById('toc');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Phones: a tab strip sticks to the top of the screen while you read (the floating index icon is hidden there).
  // Pages whose sections carry data-phase get four tabs (Discover, Define, Ideate, Reflect), placed right after the overview; other pages get one tab per section.
  const PHASES = [['discover', 'Discover'], ['define', 'Define'], ['ideate', 'Design'], ['reflect', 'Reflect']];
  const phased = [...document.querySelectorAll('.cs-main [data-phase]')];
  let tabs = [], tabList = null;
  const makeStrip = () => { const strip = document.createElement('nav'); strip.className = 'cs-tabs'; strip.setAttribute('aria-label', 'Sections of this case study'); tabList = document.createElement('div'); tabList.className = 'cs-tabs__list'; strip.appendChild(tabList); return strip; };
  if (phased.length) {
    const strip = makeStrip(); strip.classList.add('cs-tabs--phases');
    tabs = PHASES.map(([key, label]) => {
      const first = phased.find(g => g.dataset.phase === key);
      const t = document.createElement(first ? 'a' : 'span'); t.textContent = label; t.dataset.phase = key;
      if (first) t.href = '#' + first.id; else { t.className = 'is-soon'; t.setAttribute('aria-disabled', 'true'); }
      tabList.appendChild(t); return t;
    });
    phased[0].parentNode.insertBefore(strip, phased[0]);   // appears once the overview has been read, then stays on top
  } else if (links.length && groups[0]) {
    const strip = makeStrip();
    tabs = links.map(a => { const t = document.createElement('a'); t.href = a.getAttribute('href'); t.textContent = a.textContent; tabList.appendChild(t); return t; });
    groups[0].parentNode.insertBefore(strip, groups[0]);
  }
  const showTab = t => { if (t.classList.contains('is-active') && tabList.scrollWidth > tabList.clientWidth) tabList.scrollTo({ left: Math.max(0, t.offsetLeft - (tabList.clientWidth - t.offsetWidth) / 2), behavior: reduce ? 'auto' : 'smooth' }); };
  const setActive = id => {
    links.forEach(a => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (phased.length) return;   // the phase tabs follow setPhase below
    tabs.forEach((t, i) => {
      const on = links[i].getAttribute('href') === '#' + id;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      showTab(t);
    });
  };
  const setPhase = key => tabs.forEach(t => {
    const on = !!key && t.dataset.phase === key;
    t.classList.toggle('is-active', on);
    if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    showTab(t);
  });
  const closeToc = () => { toc.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => {
    const open = toc.classList.toggle('is-open'); btn.setAttribute('aria-expanded', String(open));
  });
  // a tap anywhere else on the screen (or Escape) closes the open index
  document.addEventListener('click', e => { if (toc.classList.contains('is-open') && !toc.contains(e.target) && !btn.contains(e.target)) closeToc(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && toc.classList.contains('is-open')) { closeToc(); btn.focus(); } });
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const t = document.querySelector(a.getAttribute('href'));
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.getAttribute('href'));
    setActive(t.id); closeToc();
  }));
  tabs.filter(t => t.getAttribute('href')).forEach(t => t.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(t.getAttribute('href'));
    if (phased.length) {
      // land with the start of the phase 40px under the tab bar, then check again once the scroll has settled (images above can still shift the page)
      const goTo = how => { const y = Math.max(0, Math.round(target.getBoundingClientRect().top + scrollY - (document.querySelector(".cs-tabs").offsetHeight + 40))); if (how === 'fix') { if (Math.abs(y - scrollY) > 2) scrollTo({ top: y, behavior: 'auto' }); } else scrollTo({ top: y, behavior: how }); };
      goTo(reduce ? 'auto' : 'smooth');
      setTimeout(() => goTo('fix'), 900); setTimeout(() => goTo('fix'), 1800);
    } else {
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    history.replaceState(null, '', t.getAttribute('href'));
    setActive(target.id); if (phased.length) setPhase(target.dataset.phase);
  }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeToc(); });
  if (!links.length) return;   // a page with no sections yet: the index icon and sheet still open and close, there is just nothing to highlight
  // The active entry is the last section whose top has passed the reading line (just under the nav)
  let ticking = false;
  function spy() {
    ticking = false;
    const line = innerHeight * 0.3; let cur = groups[0];
    groups.forEach(g => { if (g.getBoundingClientRect().top <= line) cur = g; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = groups[groups.length - 1];
    setActive(cur.id);
    if (phased.length) {   // the phase tab of the section being read (none while the cover and overview are on screen)
      let ph = null; phased.forEach(g => { if (g.getBoundingClientRect().top <= line) ph = g.dataset.phase; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) ph = phased[phased.length - 1].dataset.phase;
      setPhase(ph);
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  addEventListener('resize', spy);
  spy();
  if (location.hash && document.querySelector(location.hash)) setTimeout(() => document.querySelector(location.hash).scrollIntoView(), 50);
})();

// Nav: the pen circles "Work" when a case study opens (same hand-drawn circle as on the home page)
(function () {
  const links = document.querySelector('.nav__links'), item = links && links.querySelector('.nav__item--active'); if (!item) return;
  const circle = document.createElement('span'); circle.className = 'nav__circle'; circle.setAttribute('aria-hidden', 'true'); links.insertBefore(circle, links.firstChild);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function place() {
    const lr = links.getBoundingClientRect(), r = item.getBoundingClientRect();
    Object.assign(circle.style, { left: (r.left - lr.left) + 'px', top: (r.bottom - lr.top + 2) + 'px', width: r.width + 'px', height: '3px', opacity: 1 });   // 3px underline
  }
  place(); addEventListener('resize', place);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  if (!reduce && circle.animate) circle.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 450, delay: 150, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
})();

// Back-to-top button (after the halfway point) and "Explore other projects" folders at the end
(function () {
  const cs = document.querySelector('.cs'), main = document.querySelector('.cs-main'); if (!cs || !main) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // back to top: appears once the first two sections are done
  const up = document.createElement('button'); up.className = 'cs-top'; up.type = 'button'; up.setAttribute('aria-label', 'Back to top'); up.hidden = true;
  up.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 12l6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(up);
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  let tick = false;
  const phone = matchMedia('(max-width: 700px)'), root = document.documentElement;
  function check() {
    tick = false;
    if (phone.matches) {
      // phones: the tab bar is only there at the very start of the case study; once you scroll it goes and only the back-to-top button stays
      const scrolled = scrollY > 24;
      root.classList.toggle('cs-scrolled', scrolled);
      up.hidden = !scrolled;
      return;
    }
    root.classList.remove('cs-scrolled');
    const groups = main.querySelectorAll('.cs-group'), third = groups[2] || groups[groups.length - 1];
    up.hidden = !(third && third.getBoundingClientRect().top <= 110);   // shows once the first two sections are done
  }
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(check); } }, { passive: true }); addEventListener('resize', check); check();
  // 3) explore the other two projects (the same folders as on the home page)
  const PROJECTS = [{"name": "Vitta", "full": "Vitta \u2013 An AI banking assistant", "href": "vitta.html", "tagline": "", "image": "assets/project-vitta-clean.webp", "height": 378, "tab": {"src": "assets/vitta-tab.webp", "text": "Click to read case study", "color": "#14306f", "top": -11.5, "h": 52, "clip": "polygon(11.5px 0px, 192px 0px, 191.75px 53.5px, 190.75px 54px, 189.75px 54.5px, 188.75px 54.5px, 187.75px 54.5px, 186.75px 54.5px, 185.75px 54px, 184.75px 54px, 183.75px 54px, 182.75px 54px, 181.75px 54.5px, 180.75px 54.5px, 179.75px 54.5px, 178.75px 54.5px, 177.75px 54px, 176.75px 54px, 175.75px 54px, 174.75px 54px, 173.75px 54px, 172.75px 54px, 171.75px 54px, 170.75px 54px, 169.75px 54px, 168.75px 54px, 167.75px 54px, 166.75px 54px, 165.75px 54px, 164.75px 54px, 163.75px 54px, 162.75px 54px, 161.75px 54px, 160.75px 54px, 159.75px 54px, 158.75px 54px, 157.75px 54px, 156.75px 54px, 155.75px 54px, 154.75px 54px, 153.75px 54px, 152.75px 54px, 151.75px 54px, 150.75px 54px, 149.75px 54px, 148.75px 54px, 147.75px 54px, 146.75px 54px, 145.75px 54.5px, 144.75px 54.5px, 143.75px 54px, 142.75px 54px, 141.75px 54px, 140.75px 54.5px, 139.75px 54px, 138.75px 54.5px, 137.75px 54.5px, 136.75px 54.5px, 135.75px 54px, 134.75px 54px, 133.75px 54px, 132.75px 54px, 131.75px 54px, 130.75px 54px, 129.75px 54px, 128.75px 54.5px, 127.75px 54px, 126.75px 54px, 125.75px 54px, 124.75px 54px, 123.75px 54px, 122.75px 54px, 121.75px 54px, 120.75px 54px, 119.75px 54px, 118.75px 54px, 117.75px 54px, 116.75px 54px, 115.75px 54px, 114.75px 54px, 113.75px 54px, 112.75px 54px, 111.75px 54px, 110.75px 54px, 109.75px 54px, 108.75px 54px, 107.75px 54px, 106.75px 54px, 105.75px 54px, 104.75px 54px, 103.75px 54px, 102.75px 54px, 101.75px 54px, 100.75px 54px, 99.75px 54px, 98.75px 54px, 97.75px 54px, 96.75px 54px, 95.75px 54px, 94.75px 54px, 93.75px 54px, 92.75px 54px, 91.75px 54px, 90.75px 54px, 89.75px 54px, 88.75px 54px, 87.75px 54px, 86.75px 54px, 85.75px 54px, 84.75px 54px, 83.75px 54px, 82.75px 54px, 81.75px 54px, 80.75px 54px, 79.75px 54px, 78.75px 54px, 77.75px 54px, 76.75px 54px, 75.75px 54.5px, 74.75px 54.5px, 73.75px 54px, 72.75px 54px, 71.75px 54px, 70.75px 54px, 69.75px 54px, 68.75px 54px, 67.75px 54px, 66.75px 54px, 65.75px 54px, 64.75px 54px, 63.75px 54px, 62.75px 54px, 61.75px 54px, 60.75px 54px, 59.75px 54px, 58.75px 54px, 57.75px 54px, 56.75px 54px, 55.75px 54px, 54.75px 54px, 53.75px 54px, 52.75px 54px, 51.75px 54px, 50.75px 54px, 49.75px 54px, 48.75px 54px, 47.75px 54px, 46.75px 54px, 45.75px 54px, 44.75px 54px, 43.75px 54px, 42.75px 54px, 41.75px 54px, 40.75px 54px, 39.75px 54px, 38.75px 54px, 37.75px 54.5px, 36.75px 54px, 35.75px 54px, 34.75px 54px, 33.75px 54px, 32.75px 54px, 31.75px 54px, 30.75px 54px, 29.75px 54px, 28.75px 54px, 27.75px 54px, 26.75px 54px, 25.75px 54px, 24.75px 54px, 23.75px 54px, 22.75px 54px, 21.75px 53.5px, 20.75px 53.5px, 19.75px 53.5px, 18.75px 53px, 17.75px 52.5px, 16.75px 52px, 15.75px 51.5px, 14.75px 50px, 13.75px 49px, 12.75px 47.5px, 11.75px 40.5px, 11.75px 40.5px)"}, "file": "vitta.html"}, {"name": "Breezy", "full": "Breezy \u2013 A breath-controlled game for children", "href": "breezy.html", "tagline": "", "image": "assets/project-breezy-clean.webp", "height": 416, "tab": {"src": "assets/breezy-tab.webp", "text": "Click to read case study", "color": "#ffffff", "top": -10, "h": 56, "clip": "polygon(11.5px 0px, 192.5px 0px, 192.25px 57px, 191.25px 58px, 190.25px 58.5px, 189.25px 58.5px, 188.25px 58.5px, 187.25px 58.5px, 186.25px 58.5px, 185.25px 58.5px, 184.25px 58.5px, 183.25px 58.5px, 182.25px 58.5px, 181.25px 58.5px, 180.25px 58.5px, 179.25px 58.5px, 178.25px 58.5px, 177.25px 58.5px, 176.25px 58.5px, 175.25px 58.5px, 174.25px 58.5px, 173.25px 58.5px, 172.25px 58.5px, 171.25px 58.5px, 170.25px 58.5px, 169.25px 58.5px, 168.25px 58.5px, 167.25px 58.5px, 166.25px 58.5px, 165.25px 58.5px, 164.25px 58.5px, 163.25px 58px, 162.25px 58.5px, 161.25px 58.5px, 160.25px 58.5px, 159.25px 58.5px, 158.25px 58.5px, 157.25px 58.5px, 156.25px 58.5px, 155.25px 58.5px, 154.25px 58.5px, 153.25px 58.5px, 152.25px 58.5px, 151.25px 58.5px, 150.25px 58.5px, 149.25px 58.5px, 148.25px 58.5px, 147.25px 58.5px, 146.25px 58.5px, 145.25px 58.5px, 144.25px 58.5px, 143.25px 58px, 142.25px 58.5px, 141.25px 58.5px, 140.25px 58.5px, 139.25px 58.5px, 138.25px 58.5px, 137.25px 58.5px, 136.25px 58.5px, 135.25px 58.5px, 134.25px 58.5px, 133.25px 58.5px, 132.25px 58.5px, 131.25px 58.5px, 130.25px 58.5px, 129.25px 58.5px, 128.25px 58.5px, 127.25px 58.5px, 126.25px 58.5px, 125.25px 58.5px, 124.25px 58.5px, 123.25px 58.5px, 122.25px 58.5px, 121.25px 58.5px, 120.25px 58.5px, 119.25px 58.5px, 118.25px 58.5px, 117.25px 58.5px, 116.25px 58.5px, 115.25px 58.5px, 114.25px 58.5px, 113.25px 58.5px, 112.25px 58.5px, 111.25px 58.5px, 110.25px 58.5px, 109.25px 58.5px, 108.25px 58.5px, 107.25px 58.5px, 106.25px 58.5px, 105.25px 58.5px, 104.25px 58.5px, 103.25px 58.5px, 102.25px 58.5px, 101.25px 58.5px, 100.25px 58.5px, 99.25px 58.5px, 98.25px 58.5px, 97.25px 58.5px, 96.25px 58.5px, 95.25px 58.5px, 94.25px 58.5px, 93.25px 58.5px, 92.25px 58.5px, 91.25px 58.5px, 90.25px 58.5px, 89.25px 58.5px, 88.25px 58.5px, 87.25px 58.5px, 86.25px 58.5px, 85.25px 58.5px, 84.25px 58.5px, 83.25px 58.5px, 82.25px 58.5px, 81.25px 58.5px, 80.25px 58.5px, 79.25px 58.5px, 78.25px 58.5px, 77.25px 58.5px, 76.25px 58.5px, 75.25px 58.5px, 74.25px 58.5px, 73.25px 58.5px, 72.25px 58px, 71.25px 58px, 70.25px 58.5px, 69.25px 58.5px, 68.25px 58.5px, 67.25px 58.5px, 66.25px 58.5px, 65.25px 58.5px, 64.25px 58.5px, 63.25px 58.5px, 62.25px 58.5px, 61.25px 58.5px, 60.25px 58.5px, 59.25px 58.5px, 58.25px 58.5px, 57.25px 58.5px, 56.25px 58.5px, 55.25px 58.5px, 54.25px 58.5px, 53.25px 58.5px, 52.25px 58.5px, 51.25px 58.5px, 50.25px 58.5px, 49.25px 58.5px, 48.25px 58.5px, 47.25px 58.5px, 46.25px 58.5px, 45.25px 58.5px, 44.25px 58.5px, 43.25px 58.5px, 42.25px 58.5px, 41.25px 58.5px, 40.25px 58.5px, 39.25px 58.5px, 38.25px 58.5px, 37.25px 58.5px, 36.25px 58.5px, 35.25px 58.5px, 34.25px 58.5px, 33.25px 58.5px, 32.25px 58.5px, 31.25px 58.5px, 30.25px 58.5px, 29.25px 58.5px, 28.25px 58.5px, 27.25px 58.5px, 26.25px 58.5px, 25.25px 58.5px, 24.25px 58.5px, 23.25px 58.5px, 22.25px 58px, 21.25px 58px, 20.25px 58.5px, 19.25px 58px, 18.25px 57.5px, 17.25px 57px, 16.25px 56px, 15.25px 55.5px, 14.25px 54.5px, 13.25px 52.5px, 12.25px 52px, 11.75px 50.5px)"}, "file": "breezy.html"}, {"name": "Svaroots", "full": "Svaroots Dashboard Ops", "href": "svaroots.html", "tagline": "", "image": "assets/project-svaroots-clean.webp", "height": 377, "tab": {"src": "assets/svaroots-tab.webp", "text": "Click to read case study", "color": "#fff7f2"}, "file": "svaroots.html"}, {"name": "PromptKit", "full": "PromptKit \u2013 An AI prompt library for designers", "href": "promptkit.html", "tagline": "", "image": "assets/project-promptkit-clean.webp?v=20261240g", "height": 379, "tab": {"src": "assets/promptkit-tab.webp", "text": "Click to read case study", "color": "#ffffff", "top": -10, "h": 56, "clip": "polygon(11.5px 0px, 192.5px 0px, 192.25px 56.5px, 191.25px 58px, 190.25px 58px, 189.25px 58px, 188.25px 58.5px, 187.25px 58.5px, 186.25px 58.5px, 185.25px 58.5px, 184.25px 58.5px, 183.25px 58.5px, 182.25px 58.5px, 181.25px 58.5px, 180.25px 58.5px, 179.25px 58.5px, 178.25px 58.5px, 177.25px 58.5px, 176.25px 58.5px, 175.25px 58.5px, 174.25px 58.5px, 173.25px 58.5px, 172.25px 58.5px, 171.25px 58.5px, 170.25px 58.5px, 169.25px 58.5px, 168.25px 58.5px, 167.25px 58.5px, 166.25px 58.5px, 165.25px 58.5px, 164.25px 58px, 163.25px 58px, 162.25px 58px, 161.25px 58.5px, 160.25px 58px, 159.25px 58.5px, 158.25px 58.5px, 157.25px 58.5px, 156.25px 58.5px, 155.25px 58.5px, 154.25px 58.5px, 153.25px 58.5px, 152.25px 58.5px, 151.25px 58.5px, 150.25px 58.5px, 149.25px 58.5px, 148.25px 58.5px, 147.25px 58.5px, 146.25px 58.5px, 145.25px 58.5px, 144.25px 58px, 143.25px 58px, 142.25px 58.5px, 141.25px 58.5px, 140.25px 58.5px, 139.25px 58.5px, 138.25px 58.5px, 137.25px 58.5px, 136.25px 58.5px, 135.25px 58.5px, 134.25px 58.5px, 133.25px 58.5px, 132.25px 58px, 131.25px 58.5px, 130.25px 58.5px, 129.25px 58.5px, 128.25px 58.5px, 127.25px 58.5px, 126.25px 58.5px, 125.25px 58.5px, 124.25px 58.5px, 123.25px 58.5px, 122.25px 58.5px, 121.25px 58.5px, 120.25px 58.5px, 119.25px 58px, 118.25px 58.5px, 117.25px 58.5px, 116.25px 58px, 115.25px 58px, 114.25px 58.5px, 113.25px 58.5px, 112.25px 58.5px, 111.25px 58.5px, 110.25px 58.5px, 109.25px 58.5px, 108.25px 58.5px, 107.25px 58.5px, 106.25px 58.5px, 105.25px 58.5px, 104.25px 58.5px, 103.25px 58.5px, 102.25px 58.5px, 101.25px 58.5px, 100.25px 58.5px, 99.25px 58.5px, 98.25px 58.5px, 97.25px 58.5px, 96.25px 58.5px, 95.25px 58.5px, 94.25px 58.5px, 93.25px 58.5px, 92.25px 58.5px, 91.25px 58.5px, 90.25px 58.5px, 89.25px 58.5px, 88.25px 58.5px, 87.25px 58.5px, 86.25px 58.5px, 85.25px 58.5px, 84.25px 58.5px, 83.25px 58.5px, 82.25px 58.5px, 81.25px 58.5px, 80.25px 58.5px, 79.25px 58.5px, 78.25px 58.5px, 77.25px 58.5px, 76.25px 58.5px, 75.25px 58.5px, 74.25px 58.5px, 73.25px 58px, 72.25px 58.5px, 71.25px 58px, 70.25px 58.5px, 69.25px 58.5px, 68.25px 58.5px, 67.25px 58.5px, 66.25px 58.5px, 65.25px 58.5px, 64.25px 58.5px, 63.25px 58.5px, 62.25px 58.5px, 61.25px 58.5px, 60.25px 58.5px, 59.25px 58.5px, 58.25px 58.5px, 57.25px 58.5px, 56.25px 58.5px, 55.25px 58.5px, 54.25px 58.5px, 53.25px 58.5px, 52.25px 58.5px, 51.25px 58.5px, 50.25px 58.5px, 49.25px 58.5px, 48.25px 58.5px, 47.25px 58.5px, 46.25px 58.5px, 45.25px 58.5px, 44.25px 58.5px, 43.25px 58.5px, 42.25px 58.5px, 41.25px 58.5px, 40.25px 58.5px, 39.25px 58.5px, 38.25px 58.5px, 37.25px 58.5px, 36.25px 58.5px, 35.25px 58.5px, 34.25px 58.5px, 33.25px 58.5px, 32.25px 58.5px, 31.25px 58.5px, 30.25px 58.5px, 29.25px 58.5px, 28.25px 58.5px, 27.25px 58.5px, 26.25px 58.5px, 25.25px 58.5px, 24.25px 58.5px, 23.25px 58.5px, 22.25px 58px, 21.25px 58px, 20.25px 58.5px, 19.25px 58px, 18.25px 57.5px, 17.25px 57px, 16.25px 56px, 15.25px 55.5px, 14.25px 54.5px, 13.25px 52.5px, 12.25px 52px, 11.75px 50.5px)"}, "file": "promptkit.html"}];
  const here = PROJECTS.findIndex(p => location.pathname.split('/').pop().replace(/\.html$/, '') === p.file.replace(/\.html$/, ''));
  if (here < 0) return;
  const others = [PROJECTS[(here + 1) % PROJECTS.length], PROJECTS[(here + 2) % PROJECTS.length]];
  const sec = document.createElement('section'); sec.className = 'cs-explore'; sec.setAttribute('aria-labelledby', 'explore-h');
  sec.innerHTML = '<h2 id="explore-h">Explore other projects</h2><div class="cs-explore__grid"></div>';
  const grid = sec.querySelector('.cs-explore__grid');
  others.forEach(p => {
    const card = document.createElement('article'); card.className = 'card';
    card.innerHTML = '<div class="card__media"><img class="card__image" alt="" width="566" height="' + p.height + '" style="height:' + p.height + 'px"></div>' +
      '<div class="card__titles"><p class="card__name"></p><p class="card__tagline"></p></div>';
    card.querySelector('.card__image').src = p.image;
    card.querySelector('.card__name').textContent = p.full; card.querySelector('.card__tagline').textContent = p.tagline; if (!p.tagline) card.querySelector('.card__tagline').hidden = true;
    const a = document.createElement('a'); a.className = 'card__link'; a.href = p.href; a.setAttribute('aria-label', 'Read the ' + p.name + ' case study'); card.appendChild(a);
    const t = p.tab, tab = document.createElement('div'); tab.className = 'card__tab'; tab.setAttribute('aria-hidden', 'true');
    tab.innerHTML = '<div class="card__tab-inner"><img src="' + t.src + '" alt=""><span></span></div>';
    const span = tab.querySelector('span'); span.textContent = t.text; span.style.color = t.color;
    if (t.clip) { Object.assign(tab.style, { left: '345px', top: t.top + 'px', width: '205px', height: (14 + t.h) + 'px', clipPath: t.clip }); Object.assign(tab.firstChild.style, { width: '205px', height: t.h + 'px' }); }
    const media = card.querySelector('.card__media'); media.appendChild(tab);
    // the Breezy folder is taller than the others, so it is squashed a touch (and its tab text kept upright) to match their size
    if (p.name === 'Breezy') { media.dataset.k = '0.9115'; media.style.transformOrigin = 'top center'; media.style.transform = 'scaleY(0.9115)'; span.style.transform = 'scaleY(1.097)'; }
    grid.appendChild(card);
  });
  const backLink = main.querySelector('.cs-back'); main.insertBefore(sec, backLink);
  const fitTabs = () => sec.querySelectorAll('.card__media').forEach(m => { m.style.setProperty('--z', Math.min(1, m.clientWidth / 566)); if (m.dataset.k) m.style.marginBottom = (-m.offsetHeight * (1 - m.dataset.k)) + 'px'; });
  if (window.ResizeObserver) new ResizeObserver(fitTabs).observe(grid); else addEventListener('resize', fitTabs);
  fitTabs();
})();

/* the contents list stays 100px from the left edge of the screen: on wide screens it steps out to the left of the page column by whatever it takes */
(() => {
  const cs = document.querySelector('.cs'), toc = document.querySelector('.cs-toc');
  if (!cs || !toc) return;
  const fit = () => {
    cs.style.removeProperty('--toc-shift');
    if (innerWidth <= 1000) return;
    const left = toc.getBoundingClientRect().left;
    if (left > 100.5) cs.style.setProperty('--toc-shift', (100 - left) + 'px');
  };
  fit(); addEventListener('resize', fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

/* images marked data-zoom open full size in an overlay: click, the cross or Escape closes it.
   Pictures marked data-zoom-pan open whole (fitted to the screen) and can be pinched, dragged, double-tapped or wheel-zoomed. */
(() => {
  const btns = document.querySelectorAll('[data-zoom]');
  if (!btns.length) return;
  const box = document.createElement('div');
  box.className = 'cs-zoom'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Full-size image');
  box.innerHTML = '<img alt=""><button type="button" class="cs-zoom__x" aria-label="Close"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button><p class="cs-zoom__hint">Pinch to zoom, drag to move, double-tap to reset</p>';
  document.body.appendChild(box);
  const big = box.querySelector('img');
  let from = null, pan = false, s = 1, tx = 0, ty = 0;
  const pts = new Map();
  let g = null, lastTap = 0;
  const MAX = 5;
  const apply = () => { big.style.transform = pan ? 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')' : ''; const h = box.querySelector('.cs-zoom__hint'); if (h) h.style.opacity = (pan && s > 1.02) ? '0' : ''; };   // the instructions would sit on top of a zoomed picture
  const clamp = () => {
    if (s <= 1) { s = 1; tx = 0; ty = 0; return; }
    const w = big.offsetWidth, h = big.offsetHeight, mx = (w * s - w) / 2 + 40, my = (h * s - h) / 2 + 40;
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  };
  const centre = () => { const r = big.getBoundingClientRect(); return { x: r.left + r.width / 2 - tx, y: r.top + r.height / 2 - ty }; };
  // zoom to scale ns keeping the point (px, py) of the screen where it is
  const zoomAt = (ns, px, py) => {
    const c = centre(), u = { x: (px - c.x - tx) / s, y: (py - c.y - ty) / s };
    s = Math.max(1, Math.min(MAX, ns)); tx = px - c.x - u.x * s; ty = py - c.y - u.y * s; clamp(); apply();
  };
  // the cross sits just above the top-right corner of the picture, never on top of it
  const xBtn = box.querySelector('.cs-zoom__x');
  const placeX = () => {
    if (box.hidden) return;
    xBtn.style.transform = 'none'; const sv = big.style.transform; big.style.transform = '';
    const r = big.getBoundingClientRect(); big.style.transform = sv;
    const sz = xBtn.offsetWidth || 40;
    xBtn.style.right = 'auto'; xBtn.style.left = Math.max(8, Math.min(innerWidth - sz - 8, r.right - sz)) + 'px'; xBtn.style.top = Math.max(8, r.top - sz - 8) + 'px';
    const hint = box.querySelector('.cs-zoom__hint'); if (hint) { hint.style.bottom = 'auto'; hint.style.top = Math.round(r.bottom + 12) + 'px'; }   // the instructions sit right under the picture
  };
  addEventListener('resize', placeX);
  const close = () => { box.hidden = true; document.documentElement.style.overflow = ''; pts.clear(); g = null; if (from) from.focus(); };
  btns.forEach(b => b.addEventListener('click', () => {
    const im = b.querySelector('img'); if (!im) return;
    from = b; big.src = im.currentSrc || im.src; big.alt = im.alt;
    pan = b.hasAttribute('data-zoom-pan'); box.classList.toggle('cs-zoom--pz', pan);
    s = 1; tx = 0; ty = 0; apply();
    box.hidden = false; document.documentElement.style.overflow = 'hidden'; box.querySelector('.cs-zoom__x').focus();
    placeX(); if (!big.complete) big.addEventListener('load', placeX, { once: true });
  }));
  box.addEventListener('click', close);
  big.addEventListener('click', e => { if (pan) e.stopPropagation(); });   // a tap on a pannable picture must not close it
  big.addEventListener('pointerdown', e => {
    if (!pan) return;
    try { big.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b2] = [...pts.values()]; g = { d: Math.hypot(a.x - b2.x, a.y - b2.y) || 1, s0: s }; }
    else if (pts.size === 1) {
      const now = Date.now();
      if (now - lastTap < 300) { if (s > 1) { s = 1; tx = 0; ty = 0; apply(); } else zoomAt(2.5, e.clientX, e.clientY); lastTap = 0; } else lastTap = now;
    }
  });
  big.addEventListener('pointermove', e => {
    if (!pan || !pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && g) {
      const [a, b2] = [...pts.values()], d = Math.hypot(a.x - b2.x, a.y - b2.y) || 1;
      zoomAt(g.s0 * d / g.d, (a.x + b2.x) / 2, (a.y + b2.y) / 2);
    } else if (pts.size === 1 && s > 1) { tx += dx; ty += dy; clamp(); apply(); }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) g = null; };
  big.addEventListener('pointerup', up); big.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { if (!pan || box.hidden) return; e.preventDefault(); zoomAt(s * Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY); }, { passive: false });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
})();

// Flowchart: on wide screens the trunk sits left of the two paths and a curly brace "{" joins them (drawn from measured positions so it always lines up);
// on narrower screens the CSS brackets are used and no brace is drawn.
(function () {
  const grid = document.querySelector('.fl-grid');
  if (!grid) return;
  const trunk = grid.querySelector('.fl-trunk'), pa = grid.querySelector('.fl-lane--a .fl-pill'), pb = grid.querySelector('.fl-lane--b .fl-pill');
  if (!trunk || !pa || !pb) return;
  const NS = 'http://www.w3.org/2000/svg';
  let svg = null;
  function draw() {
    trunk.style.transform = '';
    const g = grid.getBoundingClientRect(), t = trunk.getBoundingClientRect(), a = pa.getBoundingClientRect(), b = pb.getBoundingClientRect();
    const wide = t.right <= a.left - 20;           // trunk is beside the paths, not above them
    grid.classList.toggle('fl-grid--brace', wide);
    if (!wide) { if (svg) { svg.remove(); svg = null; } return; }
    if (!svg) {
      svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'fl-brace'); svg.setAttribute('aria-hidden', 'true');
      svg.appendChild(document.createElementNS(NS, 'path')); grid.appendChild(svg);
    }
    const ya = a.top + a.height / 2 - g.top, yb = b.top + b.height / 2 - g.top, xp = a.left - g.left;
    const x0 = t.right - g.left, ym = (ya + yb) / 2;      // the trunk is moved so its middle sits halfway between the two paths
    trunk.style.transform = `translateY(${Math.round(ym - (t.top + t.height / 2 - g.top))}px)`;
    const xs = x0 + 24, r = 16, tip = x0 + 8;      // xs: the vertical line, tip: where the brace points at the trunk
    const d = [
      `M ${x0} ${ym} H ${tip}`,
      `M ${tip} ${ym} Q ${xs} ${ym} ${xs} ${ym - r} V ${ya + r} Q ${xs} ${ya} ${xs + r} ${ya} H ${xp}`,
      `M ${tip} ${ym} Q ${xs} ${ym} ${xs} ${ym + r} V ${yb - r} Q ${xs} ${yb} ${xs + r} ${yb} H ${xp}`
    ].join(' ');
    svg.setAttribute('width', g.width); svg.setAttribute('height', g.height);
    svg.firstChild.setAttribute('d', d);
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(grid);
  addEventListener('resize', queue); addEventListener('load', queue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  grid.querySelectorAll('img').forEach(i => { if (!i.complete) i.addEventListener('load', queue); });
  queue();
})();

// Phones: Project metadata starts closed (tap to open); on larger screens it stays open.
(function () {
  const d = document.getElementById('metadata');
  if (d && d.tagName === 'DETAILS' && matchMedia('(max-width: 700px)').matches) d.removeAttribute('open');
})();

// The live game in the laptop frame: it loads when Play is pressed (so its sound never starts by itself) and is taken away again when it scrolls out of view.
(() => {
  document.querySelectorAll('.cs-laptop').forEach(lap => {
  const screen = lap.querySelector('.cs-laptop__screen'), play = lap.querySelector('.cs-laptop__play'), cta = lap.querySelector('.cs-laptop__cta'), small = matchMedia('(max-width: 900px)');
  let frame = null;
  const stop = () => { if (frame) { frame.remove(); frame = null; } cta.hidden = false; };
  play.addEventListener('click', () => {
    if (small.matches || lap.dataset.embed === 'no') { window.open(lap.dataset.open || lap.dataset.src, '_blank', 'noopener'); return; }   // too small to play in place, or a page that cannot be framed: open it in its own tab
    frame = document.createElement('iframe');
    frame.className = 'cs-laptop__frame'; frame.src = lap.dataset.src; frame.title = lap.dataset.title || 'Breezy game prototype';
    frame.allow = 'autoplay; fullscreen; clipboard-write'; frame.setAttribute('allowfullscreen', '');
    screen.appendChild(frame); cta.hidden = true; frame.focus();
  });
  new IntersectionObserver(es => { if (frame && !es[0].isIntersecting) stop(); }, { threshold: 0.15 }).observe(lap);
  small.addEventListener('change', () => { if (small.matches) stop(); });
  });
})();


/* mapping exercises to gameplay: the recordings play one at a time, in order, and only while on screen; each has a play / pause button */
(function () {
  var vids = [].slice.call(document.querySelectorAll(".cs-map__video"));
  if (!vids.length) return;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !("IntersectionObserver" in window)) {
    vids.forEach(function (v) { v.src = csVsrc(v); v.controls = true; v.preload = "none"; });
    return;
  }
  var seen = vids.map(function () { return false; }), held = vids.map(function () { return false; }), cur = -1;
  function load(v) { if (!v.getAttribute("src")) { v.preload = "auto"; v.src = csVsrc(v); } }
  function nextSeen(from) {
    for (var k = 1; k <= vids.length; k++) { var i = (from + k + vids.length) % vids.length; if (seen[i] && !held[i]) return i; }
    return -1;
  }
  function play(i) {
    if (cur >= 0 && cur !== i) vids[cur].pause();
    cur = i;
    if (i < 0) return;
    var v = vids[i]; load(v); v.muted = true;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    var n = nextSeen(i); if (n >= 0 && n !== i) load(vids[n]);   // get the next one ready
  }
  var btns = vids.map(function (v, i) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "cs-map__play";
    b.setAttribute("aria-label", "Play video"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="cs-map__ico-play" d="M8 5.5v13l11-6.5z"/><path class="cs-map__ico-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    v.parentNode.appendChild(b);
    b.addEventListener("click", function () {
      if (v.paused) { held[i] = false; play(i); } else { held[i] = true; v.pause(); }
    });
    function sync() { var on = !v.paused && !v.ended; b.classList.toggle("is-playing", on); b.setAttribute("aria-label", on ? "Pause video" : "Play video"); }
    v.addEventListener("play", sync); v.addEventListener("pause", sync); v.addEventListener("ended", sync); sync();
    return b;
  });
  vids.forEach(function (v, i) {
    v.addEventListener("ended", function () {
      var n = nextSeen(i);
      if (n < 0) { cur = -1; return; }
      if (n === i) v.currentTime = 0;
      play(n);
    });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { seen[vids.indexOf(e.target)] = e.isIntersecting; });
    if (cur < 0 || !seen[cur]) { if (cur >= 0) vids[cur].pause(); play(nextSeen(cur < 0 ? -1 : cur)); }
  }, { threshold: 0.5 });
  vids.forEach(function (v) { io.observe(v); });
})();


/* decisions: the two cave clips play side by side, only while on screen; each has a play / pause button */
(function () {
  var vids = [].slice.call(document.querySelectorAll(".cs-dec__video"));
  if (!vids.length) return;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function load(v) { if (!v.getAttribute("src")) { v.preload = "auto"; v.src = csVsrc(v); } }
  if (still || !("IntersectionObserver" in window)) { vids.forEach(function (v) { load(v); v.controls = true; v.loop = false; }); return; }
  var held = vids.map(function () { return false; });   // paused by the visitor: stays paused until they press play
  vids.forEach(function (v, i) {
    var wrap = document.createElement("div"); wrap.className = "cs-dec__vwrap";
    v.parentNode.insertBefore(wrap, v); wrap.appendChild(v);
    var b = document.createElement("button");
    b.type = "button"; b.className = "cs-map__play";
    b.setAttribute("aria-label", "Play video"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="cs-map__ico-play" d="M8 5.5v13l11-6.5z"/><path class="cs-map__ico-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    wrap.appendChild(b);
    b.addEventListener("click", function () {
      if (v.paused) { held[i] = false; load(v); v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { held[i] = true; v.pause(); }
    });
    function sync() { var on = !v.paused && !v.ended; b.classList.toggle("is-playing", on); b.setAttribute("aria-label", on ? "Pause video" : "Play video"); }
    v.addEventListener("play", sync); v.addEventListener("pause", sync); v.addEventListener("ended", sync); sync();
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target, i = vids.indexOf(v);
      if (e.isIntersecting) { if (held[i]) return; load(v); v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    });
  }, { threshold: 0.4 });
  vids.forEach(function (v) { io.observe(v); });
})();


/* TL;DR: the button under the index opens a full-page summary; Esc or the close button returns to the case study */
(function () {
  var btns = [].slice.call(document.querySelectorAll(".cs-tldr-btn")), box = document.getElementById("tldr"), btn = btns[0];
  if (!btn || !box) return;
  var x = box.querySelector(".cs-tldr__x"), prevOverflow = "";
  function open() {
    var sheet = document.getElementById("toc"), tbtn = document.getElementById("toc-btn");
    if (tbtn && tbtn.getAttribute("aria-expanded") === "true") tbtn.click();   // close the phone index sheet first
    box.hidden = false; box.scrollTop = 0;
    [].forEach.call(box.querySelectorAll('[data-pk-toggle]'), function (b) { b.classList.add('is-playing'); b.setAttribute('aria-label', 'Pause animation'); });
    [].forEach.call(box.querySelectorAll('iframe[data-src]'), function (f) { if (!f.getAttribute('src')) f.src = f.getAttribute('data-src'); });   // the walkthroughs only start once the summary is open
    prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";
    box.classList.remove("is-in"); void box.offsetWidth; box.classList.add("is-in");
    btns.forEach(function (b) { b.setAttribute("aria-expanded", "true"); }); x.focus({ preventScroll: true });
  }
  function close() {
    if (box.hidden) return;
    box.hidden = true; document.documentElement.style.overflow = prevOverflow;
    [].forEach.call(box.querySelectorAll('iframe[data-src]'), function (f) { f.removeAttribute('src'); });   // and they stop when it closes
    btns.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    var back = [].slice.call(document.querySelectorAll(".cs-tldr-btn")).filter(function (b) { return b.getClientRects().length > 0; })[0]; if (back) back.focus({ preventScroll: true });
  }
  btns.forEach(function (b) { b.setAttribute("aria-expanded", "false"); b.addEventListener("click", open); });
  // each walkthrough has a play / pause button, like the game recordings
  function pkSet(b, on) { b.classList.toggle("is-playing", on); b.setAttribute("aria-label", on ? "Pause animation" : "Play animation"); }
  box.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pk-toggle]"); if (!b) return;
    var f = b.parentNode.querySelector("iframe"), on = !b.classList.contains("is-playing"); pkSet(b, on);
    if (f && f.contentWindow) f.contentWindow.postMessage({ type: on ? "promptkit-resume" : "promptkit-pause" }, location.origin);
  });
  // the four game recordings: each loads and plays only while it is on screen inside the summary, and all stop when it closes
  var tv = [].slice.call(box.querySelectorAll(".cs-tldr__video"));
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tload(v) { if (!v.getAttribute("src")) { v.preload = "auto"; v.src = csVsrc(v); } }
  if (still || !("IntersectionObserver" in window)) {
    tv.forEach(function (v) { v.controls = true; v.addEventListener("play", function () { tload(v); }, { once: true }); v.addEventListener("click", function () { tload(v); }); });
  } else {
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (box.hidden) { v.pause(); return; }
        if (e.isIntersecting) { tload(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    }, { root: box, threshold: 0.4 });
    tv.forEach(function (v) { tio.observe(v); });
    new MutationObserver(function () { if (box.hidden) tv.forEach(function (v) { v.pause(); }); }).observe(box, { attributes: true, attributeFilter: ["hidden"] });
  }
  x.addEventListener("click", close);
  box.addEventListener("mousedown", function (e) { if (e.target === box) close(); });   // a click on the blurred page behind closes it
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !box.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab" && !box.hidden) {   // keep focus inside the summary
      var f = [].slice.call(box.querySelectorAll("button, a[href]")).filter(function (n) { return n.getClientRects().length > 0; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }, true);
})();

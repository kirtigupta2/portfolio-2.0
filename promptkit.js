/* PromptKit case study: the small interactions on this page (before/after toggle, storyboard, brainstorm notes,
   iteration tabs, replay buttons for the walkthroughs, time-saved sliders). Everything is scoped to .cs--pk. */
(function () {
  const root = document.querySelector('.cs--pk'); if (!root) return;
  const $ = (s, r) => (r || root).querySelector(s), $$ = (s, r) => [...(r || root).querySelectorAll(s)];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // numbers count up the first time they scroll into view
  const stats = $('#pk-stats');
  if (stats && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.disconnect();
      $$('b[data-to]', stats).forEach(b => { const to = +b.dataset.to, t0 = performance.now();
        (function f(n) { const q = Math.min(1, (n - t0) / 1100); b.textContent = Math.round(to * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(f); else b.textContent = to; })(t0); });
    }), { threshold: .3 });
    $$('b[data-to]', stats).forEach(b => { b.textContent = '0'; }); io.observe(stats);
  }

  // replay the animated walkthroughs
  $$('[data-replay-demo]').forEach(btn => btn.addEventListener('click', () => {
    const f = btn.closest('.pk-frame') && btn.closest('.pk-frame').querySelector('iframe');
    if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'promptkit-replay' }, location.origin);
  }));

  // problem: scattered prompts, then one library
  const sc = $('#pk-scatter');
  const SRC = [["📄","Google Doc","'good prompts v3'","#e0e7ff","12%","20%","-6deg"],["💬","Slack thread","from last sprint","#fae8ff","80%","16%","5deg"],["🕘","ChatGPT history","scroll, scroll, scroll","#d1fae5","14%","78%","4deg"],["📝","Notion page","half finished","#fef3c7","84%","80%","-5deg"],["✉️","Teammate's DM","'can you send that one?'","#ffe4e6","48%","10%","3deg"],["🧠","Memory","roughly what worked","#ede9fe","50%","90%","-3deg"],["🗒️","Sticky note","on the monitor","#ccfbf1","88%","48%","7deg"]];
  if (sc) {
    SRC.forEach((s, i) => { const d = document.createElement('div'); d.className = 'pk-chip';
      d.style.cssText = '--i:' + i + ';--c:' + s[3] + ';--x:' + s[4] + ';--y:' + s[5] + ';--r:' + s[6];
      d.innerHTML = '<span class="pk-ic">' + s[0] + '</span><div>' + s[1] + '<small>' + s[2] + '</small></div>'; sc.appendChild(d); });
    $$('[data-sc]').forEach(b => b.addEventListener('click', () => { $$('[data-sc]').forEach(x => x.setAttribute('aria-pressed', x === b)); sc.classList.toggle('pk-tidy', b.dataset.sc === '1'); }));
  }

  // ideation storyboard
  const tr = $('#pk-sbTrack'), cards = $$('.pk-sb-card', tr || root);
  if (tr && cards.length) {
    const per = () => innerWidth <= 640 ? 1 : 2;
    const step = () => cards[0].getBoundingClientRect().width + 20;
    const upd = () => { const i = Math.round(tr.scrollLeft / step()), p = per(), last = Math.min(cards.length, i + p);
      $('#pk-sbCt').textContent = (p > 1 ? (i + 1) + '–' + last : (i + 1)) + ' / ' + cards.length;
      $('#pk-sbBar').style.width = (last / cards.length * 100) + '%';
      $('#pk-sbPrev').disabled = i <= 0; $('#pk-sbNext').disabled = last >= cards.length; };
    const go = d => tr.scrollBy({ left: d * step() * per(), behavior: reduce ? 'auto' : 'smooth' });
    $('#pk-sbPrev').addEventListener('click', () => go(-1)); $('#pk-sbNext').addEventListener('click', () => go(1));
    tr.addEventListener('scroll', () => requestAnimationFrame(upd));
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    addEventListener('resize', upd); upd();
  }

  // structure: the brainstorm notes, struck through when cut from the final library
  const NT = [
    ['Interview Guide',0,1,'User Research'],['Survey Design',0,1,'User Research'],['Competitor Analysis',1,1,'User Research'],['Research Synthesis',1,1,'User Research'],
    ['Persona Creation',1,2,'User Understanding'],['Empathy Mapping',1,2,'User Understanding'],['Jobs-to-be-Done',0,2,'User Understanding'],['User Segmentation',0,2,'User Understanding'],
    ['User Journey Maps',1,3,'Journey'],['Experience Maps',0,3,'Journey'],['Service Blueprints',0,3,'Journey'],['Opportunity Mapping',1,3,'Journey'],
    ['Sitemap Generation',0,4,'Info Architecture'],['Navigation Design',0,4,'Info Architecture'],['Content Hierarchy',0,4,'Info Architecture'],['Taxonomy & Labeling',0,4,'Info Architecture'],
    ['Problem Framing',1,5,'Product Strategy'],['Feature Prioritization',0,5,'Product Strategy'],['Product Vision',0,5,'Product Strategy'],['Roadmap Planning',1,5,'Product Strategy'],
    ['User Flows',1,6,'Wireframing'],['Screen Structure',0,6,'Wireframing'],['Wireframe Generation',1,6,'Wireframing'],['Interaction Design',0,6,'Wireframing'],
    ['Design Systems',1,7,'UI & Visual'],['Component Design',1,7,'UI & Visual'],['Visual Exploration',0,7,'UI & Visual'],['Responsive Design',0,7,'UI & Visual'],
    ['UX Writing',1,8,'Content'],['Microcopy',0,8,'Content'],['Empty States',0,8,'Content'],['Content Strategy',0,8,'Content'],
    ['Usability Testing',0,9,'Testing'],['Heuristic Evaluation',0,9,'Testing'],['Accessibility Review',1,9,'Testing'],['Design Critique',0,9,'Testing'],
    ['Brainstorming',1,10,'Innovation'],['AI Experience Design',0,10,'Innovation'],['Trend Exploration',1,10,'Innovation']
  ];
  const nE = $('#pk-notes'), nW = $('#pk-notesWrap');
  if (nE && nW) {
    NT.forEach((n, k) => { const d = document.createElement('div'); d.className = 'pk-note pk-cat' + n[2] + (n[1] ? '' : ' pk-cut');
      const r = ((k * 29) % 3) - 1; d.style.cssText = '--rot:' + (r * .5) + 'deg;--k:' + k;
      d.innerHTML = '<small></small><span></span>'; d.firstChild.textContent = n[3]; d.lastChild.textContent = n[0]; nE.appendChild(d); });
    const kept = NT.filter(x => x[1]).length;
    $$('[data-nt]').forEach(b => b.addEventListener('click', () => { $$('[data-nt]').forEach(x => x.setAttribute('aria-pressed', x === b));
      const a = b.dataset.nt === '1'; nW.classList.toggle('pk-after', a);
      $('#pk-notesTitle').innerHTML = a ? 'Final library <em>' + kept + ' prompts, 9 stages</em>' : 'Brainstorm <em>39 ideas across 10 stages</em>';
      $('#pk-notesHint').textContent = a ? 'Information Architecture folded in. Every stage gets 1–2 prompts to start.' : 'Struck-through = cut from the final library';
      $('#pk-notesCount').textContent = (a ? kept : NT.length) + ' ideas'; }));
  }

  // iterations: one panel at a time
  const tabs = $$('#pk-itTabs [role="tab"]'), panels = $$('#pk-itPanels [role="tabpanel"]');
  tabs.forEach((t, i) => t.addEventListener('click', () => { tabs.forEach((x, j) => x.setAttribute('aria-selected', j === i)); panels.forEach((p, j) => { p.hidden = j !== i; }); }));

  // impact: the time-saved estimate
  const iD = $('#pk-iD'), iP = $('#pk-iP'), iM = $('#pk-iM');
  if (iD && iP && iM) {
    const fill = r => r.style.setProperty('--pk-p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
    const calc = () => { [iD, iP, iM].forEach(fill);
      $('#pk-oD').textContent = iD.value; $('#pk-oP').textContent = iP.value; $('#pk-oM').textContent = iM.value;
      const h = iD.value * iP.value * iM.value * 4.33 / 60, days = Math.round(h / 8);
      $('#pk-oH').textContent = Math.round(h); $('#pk-oDays').textContent = days;
      const dv = $('#pk-daysVis'), n = Math.min(days, 40); if (dv.children.length !== n) dv.innerHTML = new Array(n + 1).join('<i></i>'); };
    [iD, iP, iM].forEach(r => r.addEventListener('input', calc)); calc();
  }
})();

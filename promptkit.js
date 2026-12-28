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
    SRC.forEach((s, i) => { const d = document.createElement('div'); d.className = 'pk-chip'; d.dataset.k = i;
      d.style.cssText = '--i:' + i + ';--c:' + s[3] + ';--x:' + s[4] + ';--y:' + s[5] + ';--r:' + s[6];
      d.innerHTML = '<span class="pk-ic">' + s[0] + '</span><div>' + s[1] + '<small>' + s[2] + '</small></div>'; sc.appendChild(d); });
    $$('[data-sc]').forEach(b => b.addEventListener('click', () => { $$('[data-sc]').forEach(x => x.setAttribute('aria-pressed', x === b)); sc.classList.toggle('pk-tidy', b.dataset.sc === '1'); }));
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
    // dropped ideas on the left, kept ideas on the right
    const drop = document.createElement('div'), keep = document.createElement('div');
    drop.className = 'pk-notes-col pk-notes-col--drop'; keep.className = 'pk-notes-col pk-notes-col--keep'; nE.append(drop, keep);
    NT.forEach((n, k) => { const d = document.createElement('div'); d.className = 'pk-note pk-cat' + n[2] + (n[1] ? '' : ' pk-cut');
      const r = ((k * 29) % 3) - 1; d.style.cssText = '--rot:' + (r * .5) + 'deg;--k:' + k;
      d.innerHTML = '<small></small><span></span>'; d.firstChild.textContent = n[3]; d.lastChild.textContent = n[0]; (n[1] ? keep : drop).appendChild(d); });
  }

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

  // the same estimate inside the TL;DR
  $$('[data-tlcalc]').forEach(box => {
    const g = k => $('[data-i="' + k + '"]', box), o = k => $('[data-o="' + k + '"]', box);
    const rs = ['d', 'p', 'm'].map(g);
    const run = () => { rs.forEach(r => r.style.setProperty('--pk-p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'));
      ['d', 'p', 'm'].forEach(k => { o(k).textContent = g(k).value; });
      const h = g('d').value * g('p').value * g('m').value * 4.33 / 60;
      o('h').textContent = Math.round(h); o('days').textContent = Math.round(h / 8); };
    rs.forEach(r => r.addEventListener('input', run)); run();
  });
})();

// "Write me a letter" typewriter (Contact section). See WEB3FORMS_KEY below to make Send deliver the letter straight to your inbox.
  (function () {
    const SEND_TO = 'kgkirti222@gmail.com';   // the letter opens in a Gmail compose window addressed here
    const PREVIEW = true;                     // shows the small note under the typewriter after Send
    // Direct delivery: paste your free Web3Forms access key here (web3forms.com, enter kgkirti222@gmail.com, they email you the key).
    // With a key, Send posts the letter straight to your inbox and nothing opens. With no key, it falls back to opening Gmail.
    const WEB3FORMS_KEY = '0ab5f36b-1060-42b5-b2ad-a1b598ba6fcf';
    const COLS = 28, MAXLINES = 11, LH = 22, LINE0 = 169, K = 0.445, PX = 220, PY = 330, MX = 160, MY = 230;  // photo crop starts at (220,330); it is drawn at 0.445 scale at (160,230)

    const wrap = document.getElementById('tw-wrap'), tw = document.getElementById('tw');
    const sheet = document.getElementById('sheet'), linesEl = document.getElementById('lines'), loose = document.getElementById('loose');
    const hit = document.getElementById('hit'), tin = document.getElementById('tin'), keysEl = document.getElementById('keys');
    const sendBtn = document.getElementById('send'), againBtn = document.getElementById('again'), sndBtn = document.getElementById('snd');
    const env = document.getElementById('env'), live = document.getElementById('live');
    const hintEl = document.getElementById('c-hint');
    const HINTS = { name: 'first, your name (a nickname is fine), then press Enter', email: 'now your email so I can write back, then press Enter', msg: 'now write your letter, then press Send' };
    const typebars = [0, 1, 2].map(i => document.getElementById('tb' + i));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = matchMedia('(pointer: coarse)').matches;

    /* ---------- scale the 880 x 712 stage to the container ---------- */
    let scale = 1;
    const sec = document.getElementById('contact'), board = document.getElementById('c-board'), boardWrap = document.getElementById('c-boardwrap');
    const DESK_S = 0.343;                 // desktop: the machine is drawn about 190px wide, as in the Figma frame
    function fit() {
      const desk = innerWidth >= 900;
      if (desk) {
        const bs = Math.min(1, boardWrap.clientWidth / 1280);          // the 1280 x 494 board scales down together on narrower screens
        board.style.transform = 'scale(' + bs + ')'; boardWrap.style.height = (482 * bs) + 'px';
        scale = bs * DESK_S; tw.style.transform = 'scale(' + DESK_S + ')'; tw.style.setProperty('--inv', (1 / DESK_S).toFixed(4)); wrap.style.height = '';
      } else {
        board.style.transform = ''; boardWrap.style.height = '';
        scale = Math.min(1, wrap.clientWidth / 880); tw.style.transform = 'scale(' + scale + ')'; tw.style.setProperty('--inv', 1); wrap.style.height = (790 * scale) + 'px';
      }
    }
    fit(); addEventListener('resize', fit);
    const cp = document.getElementById('c-copy');
    if (cp) cp.addEventListener('click', () => {
      const addr = 'kgkirti222@gmail.com';
      const done = () => { cp.classList.add('is-done'); cp.setAttribute('aria-label', 'Email address copied'); setTimeout(() => { cp.classList.remove('is-done'); cp.setAttribute('aria-label', 'Copy email address'); }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, done);
      else { const t = document.createElement('textarea'); t.value = addr; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); }
    });

    /* ---------- keyboard: the keys are in the photo; pressing one draws a darkened, nudged copy of it on top ---------- */
    // [characters on the key, centre x, centre y, width, height] in photo pixels
    const KEYS = [
      ['1!',486,1282],['2"',552,1282],['3#',620,1282],['4$',686,1282],['5%',754,1282],['6_',819,1282],['7&',886,1282],["8'",953,1282],['9(',1020,1282],['0)',1086,1282],['-*',1152,1282],['=+',1219,1282],
      ['qQ',523,1349],['wW',587,1349],['eE',653,1349],['rR',720,1349],['tT',786,1349],['yY',853,1349],['uU',918,1349],['iI',986,1349],['oO',1050,1349],['pP',1116,1349],
      ['aA',540,1411],['sS',606,1411],['dD',671,1411],['fF',738,1411],['gG',805,1411],['hH',870,1411],['jJ',936,1411],['kK',1001,1411],['lL',1066,1411],['@',1195,1411],
      ['zZ',576,1461],['xX',640,1461],['cC',703,1461],['vV',768,1461],['bB',831,1461],['nN',901,1461],['mM',968,1461],[',;',1029,1461],['.:',1097,1461],['/?',1161,1461]
    ];
    const keyMap = {};
    function makeCap(cx, cy, w, h) {
      const el = document.createElement('div'); el.className = 'keycap';
      const left = MX + (cx - w / 2 - PX) * K, top = MY + (cy - h / 2 - PY) * K;
      el.style.cssText = 'left:' + left + 'px;top:' + top + 'px;width:' + (w * K) + 'px;height:' + (h * K) + 'px;background-size:' + (1258 * K) + 'px auto;background-position:' + (-(left - MX)) + 'px ' + (-(top - MY)) + 'px';
      keysEl.appendChild(el); return el;
    }
    KEYS.forEach(k => { const el = makeCap(k[1], k[2], 54, 46); k[0].split('').forEach(c => { keyMap[c] = el; }); });
    keyMap[' '] = makeCap(868, 1514, 556, 36);              // the space bar
    keyMap['\b'] = makeCap(1244, 1349, 54, 46);            // the » key stands in for backspace
    function pressKey(ch) {
      const el = keyMap[ch] || keyMap[(ch || '').toLowerCase()];
      if (!el) return;
      el.classList.add('down'); setTimeout(() => el.classList.remove('down'), 105);
    }

    /* ---------- sound (all synthesised, no files) ---------- */
    let actx = null, soundOn = true;
    function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
    function noise(dur, freq, q, gain, when) {
      const a = ac(); if (!a || !soundOn) return;
      const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = a.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime + (when || 0));
    }
    function tone(freq, dur, gain, when, type) {
      const a = ac(); if (!a || !soundOn) return;
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (when || 0);
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
    }
    const sfx = {
      key() { noise(.05, 2200 + Math.random() * 500, 1.2, .5); tone(150 + Math.random() * 30, .06, .22, 0, 'triangle'); },
      space() { noise(.07, 900, .9, .5); tone(95, .09, .28, 0, 'triangle'); },
      bell() { tone(2349, 1.1, .16); tone(3520, .8, .06); },
      ret() { noise(.28, 1400, .6, .35); noise(.12, 3000, 1.5, .2, .24); tone(110, .1, .25, .02, 'triangle'); },
      feed() { for (let i = 0; i < 9; i++) noise(.025, 3400, 2, .18, i * .055); },
      whoosh() { noise(.7, 1100, .4, .3); }
    };
    sndBtn.addEventListener('click', e => { e.stopPropagation(); soundOn = !soundOn; sndBtn.setAttribute('aria-pressed', soundOn); sndBtn.textContent = soundOn ? '🔊 sound on' : '🔇 sound off'; });

    /* ---------- the letter ---------- */
    // The letter has three parts, typed in this order (Enter moves on): your name, your email, then the message.
    let text = '', nameTxt = '', emailTxt = '', field = 'name', state = 'idle', bellLine = -1;
    const DATE = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const R_NAME = 0, R_EMAIL = 2, R_DATE = 4, R_DEAR = 6, R_MSG = 8;      // row numbers (a row = one typed line), counted from the first line at the platen
    const NAME_COL = 6, NAME_MAX = 22, EMAIL_COL = 0, EMAIL_MAX = 28;
    const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
    const complete = () => text.trim() !== '' && nameTxt.trim() !== '' && validEmail(emailTxt);
    function wrapText(t) {
      const out = [];
      t.split('\n').forEach(par => {
        if (par === '') { out.push(''); return; }
        let line = '';
        par.split(/(?<= )/).forEach(w => {               // keep trailing spaces with the word
          while (w.replace(/ +$/, '').length > COLS) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, COLS)); w = w.slice(COLS); }
          if ((line + w).replace(/ +$/, '').length > COLS) { out.push(line); line = w; } else line += w;
        });
        out.push(line);
      });
      return out;
    }
    const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    let chPx = 8.2;
    function measure() { const s = document.createElement('span'); s.className = 'ch'; s.style.cssText = 'position:absolute;visibility:hidden'; s.textContent = 'M'; linesEl.appendChild(s); const w = s.getBoundingClientRect().width / scale; s.remove(); if (w > 3) chPx = w; }
    function render(markLast) {
      const lines = wrapText(text); let idx = 0;
      const fresh = !!markLast;
      linesEl.innerHTML = '';
      function row(y, col, str, base, freshAt) {
        const d = document.createElement('div'); d.className = 'ln'; d.style.top = y + 'px'; if (col) d.style.marginLeft = col + 'ch';
        let html = '';
        for (let c = 0; c < str.length; c++) {
          const k = base + c, o = .78 + hash(k + 7) * .2;
          html += '<span class="ch' + (c === freshAt ? ' fresh' : '') + '" style="opacity:' + o.toFixed(2) + '">' + (str[c] === ' ' ? '&nbsp;' : str[c].replace(/&/g, '&amp;').replace(/</g, '&lt;')) + '</span>';
        }
        d.innerHTML = html; linesEl.appendChild(d);
      }
      // already printed on the sheet: the labels, the date and "Dear Kirti," at the top left
      row(LINE0 + R_NAME * LH, 0, 'from:', 5000, -1);
      row(LINE0 + (R_NAME + 1) * LH, 0, 'email:', 5100, -1);
      row(LINE0 + R_DATE * LH, 0, DATE, 5200, -1);
      row(LINE0 + R_DEAR * LH, 0, 'Dear Kirti,', 5300, -1);
      row(LINE0 + R_NAME * LH, NAME_COL, nameTxt, 8000, fresh && field === 'name' ? nameTxt.length - 1 : -1);
      row(LINE0 + R_EMAIL * LH, EMAIL_COL, emailTxt, 9000, fresh && field === 'email' ? emailTxt.length - 1 : -1);
      // the message
      let n = 0, col = 0, feed = 0;
      const totalMsg = lines.join('').length;
      lines.forEach((ln, i) => { row(LINE0 + (R_MSG + i) * LH, 0, ln, idx, (fresh && field === 'msg' && idx + ln.length === totalMsg) ? ln.length - 1 : -1); idx += ln.length; });
      if (field === 'name') { col = NAME_COL + nameTxt.length; feed = -R_NAME * LH; }
      else if (field === 'email') { col = EMAIL_COL + emailTxt.length; feed = -R_EMAIL * LH; }
      else { n = Math.max(0, lines.length - 1); col = lines[n] ? lines[n].length : 0; feed = -(R_MSG + n) * LH; }
      sheet.style.setProperty('--feed', feed + 'px');
      tw.classList.toggle('has-text', text.length > 0 || nameTxt.length > 0 || emailTxt.length > 0);
      sendBtn.disabled = !complete();
      hintEl.textContent = HINTS[field];
      return { lines, n, col };
    }
    // the bars fan out from the type basket (pivot below the centre of the basket) up to the letter position on the paper
    const PIV = { x: 440, y: 494 }, HIT_Y = 399;
    function strike(col) {
      if (reduce) return;
      const tb = typebars.find(t => !t._busy) || typebars[0]; tb._busy = true;
      const tx = 440 + (col - COLS / 2 + .5) * chPx, dx = tx - PIV.x, dy = PIV.y - HIT_Y, len = Math.hypot(dx, dy), ang = Math.atan2(dx, dy) * 180 / Math.PI;
      tb.style.height = len + 'px'; tb.style.left = PIV.x + 'px'; tb.style.top = (PIV.y - len) + 'px';
      const R = 'rotate(' + ang + 'deg)';
      tb.animate([
        { opacity: 0, transform: R + ' scaleY(.12)' },
        { opacity: 1, transform: R + ' scaleY(1.03)', offset: .38 },
        { opacity: 1, transform: R + ' scaleY(1)', offset: .52 },
        { opacity: 1, transform: R + ' scaleY(.9)', offset: .7 },
        { opacity: 0, transform: R + ' scaleY(.12)' }
      ], { duration: 170, easing: 'ease-out' }).onfinish = () => { tb._busy = false; };
    }

    let lastBell = -1;
    function goField(f, quiet) {
      field = f; render(); if (!quiet) { sfx.ret(); pressKeyEnter(); }
      const label = { msg: 'your letter', name: 'your name', email: 'your email' }[f]; say('Now typing ' + label + '.');
    }
    function nextField() {          // Enter on the name or the email
      if (field === 'name') { if (nameTxt.trim() === '') { sfx.bell(); shakeSheet(); hintEl.textContent = 'please type your name first (a nickname is fine)'; return; } goField('email'); }
      else if (field === 'email') { if (!validEmail(emailTxt)) { sfx.bell(); shakeSheet(); hintEl.textContent = emailTxt ? 'that email does not look right, can you check it?' : 'please type your email so I can write back'; return; } goField('msg'); }
    }
    function prevField() { if (field === 'msg') goField('email', true); else if (field === 'email') goField('name', true); }
    function typeChar(ch) {
      if (field === 'msg') {
        const lines0 = wrapText(text);
        if (ch === '\n') {
          if (lines0.length >= MAXLINES) { sfx.bell(); return; }
          text += '\n'; render(); pressKeyEnter(); sfx.ret(); lastBell = -1; return;
        }
        const next = text + ch, ln = wrapText(next);
        if (ln.length > MAXLINES) { sfx.bell(); shakeSheet(); return; }      // the page is full
        text = next;
        const info = render(true);
        pressKey(ch); strike(Math.max(0, info.col - 1));
        ch === ' ' ? sfx.space() : sfx.key();
        if (info.col === COLS - 6 && info.n !== lastBell) { lastBell = info.n; setTimeout(() => sfx.bell(), 60); }
        if (info.n !== lastBell && info.col < COLS - 6) lastBell = -1;
        return;
      }
      if (ch === '\n') { nextField(); return; }
      if (field === 'name') {
        if (nameTxt.length >= NAME_MAX) { sfx.bell(); shakeSheet(); return; }
        nameTxt += ch; const info = render(true); pressKey(ch); strike(info.col - 1); ch === ' ' ? sfx.space() : sfx.key();
      } else {
        if (ch === ' ') { sfx.bell(); return; }                               // no spaces in an email address
        if (emailTxt.length >= EMAIL_MAX) { sfx.bell(); shakeSheet(); return; }
        emailTxt += ch; const info = render(true); pressKey(ch); strike(info.col - 1); sfx.key();
      }
    }
    function pressKeyEnter() { tw.classList.remove('nudge'); void tw.offsetWidth; tw.classList.add('nudge'); }
    function backspace() {
      if (field === 'msg') { if (!text) { prevField(); return; } text = text.slice(0, -1); }
      else if (field === 'name') { if (!nameTxt) { prevField(); return; } nameTxt = nameTxt.slice(0, -1); }
      else { if (!emailTxt) { prevField(); return; } emailTxt = emailTxt.slice(0, -1); }
      render(); pressKey('\b'); sfx.key();
    }
    function shakeSheet() { if (reduce) return; sheet.animate([{ marginLeft: '0px' }, { marginLeft: '-4px' }, { marginLeft: '4px' }, { marginLeft: '0px' }], { duration: 180 }); }

    /* ---------- states ---------- */
    function setState(s) { state = s; sec.classList.toggle('is-idle', s === 'idle'); sec.classList.toggle('is-typing', s === 'ready' || s === 'sent'); tw.classList.toggle('is-idle', s === 'idle'); tw.classList.toggle('is-loading', s === 'loading'); tw.classList.toggle('is-typing', s === 'ready' || s === 'sent'); tw.classList.toggle('is-sent', s === 'sent'); }
    function say(msg) { live.textContent = msg; }

    function loadPaper() {
      if (state !== 'idle') return;
      ac(); setState('loading'); say('Paper is loading into the typewriter.');
      hit.setAttribute('aria-label', 'Typewriter loading');
      loose.classList.remove('is-hidden', 'is-feeding'); void loose.offsetWidth; loose.classList.add('is-feeding'); sfx.feed();
      setTimeout(() => { loose.classList.add('is-hidden'); feedNewSheet(true); }, reduce ? 0 : 1720);
    }
    // landed = the sheet has already been lowered into place; otherwise a fresh sheet slides down into the machine from above
    function feedNewSheet(landed) {
      text = ''; nameTxt = ''; emailTxt = ''; field = 'name'; render();
      sheet.classList.add('no-anim'); sheet.style.setProperty('--feed', landed ? '0px' : '-880px'); sheet.classList.remove('is-gone'); void sheet.offsetWidth;
      sheet.classList.remove('no-anim');
      if (!landed) requestAnimationFrame(() => { sheet.style.setProperty('--feed', '0px'); sfx.feed(); });
      setTimeout(() => { setState('ready'); hit.blur(); hit.tabIndex = -1; if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.tw-actions')) document.activeElement.blur(); measure(); render(); say('Ready. Start typing on your keyboard.'); if (coarse) tin.focus({ preventScroll: true }); }, reduce || landed ? 0 : 750);
    }
    hit.addEventListener('click', () => { loadPaper(); });
    document.getElementById('stack').addEventListener('click', () => { loadPaper(); });
    // keyboard users: the button is focusable; Enter / Space loads the paper
    sendBtn.disabled = true;

    againBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (state !== 'ready' && state !== 'sent') return;
      setState('loading'); sfx.feed();
      sheet.style.setProperty('--feed', '-700px');
      setTimeout(() => { env.classList.remove('go'); loose.classList.remove('is-hidden', 'is-feeding'); void loose.offsetWidth; loose.classList.add('is-feeding'); sfx.feed(); setTimeout(() => { loose.classList.add('is-hidden'); feedNewSheet(true); }, reduce ? 0 : 1720); }, reduce ? 0 : 560);
    });

    sendBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (state !== 'ready') return;
      if (!complete()) { sendBtn.classList.remove('shake'); void sendBtn.offsetWidth; sendBtn.classList.add('shake'); hintEl.textContent = nameTxt.trim() === '' ? 'please type your name first' : (!validEmail(emailTxt) ? 'please add a valid email so I can reply' : 'write your letter first'); return; }
      doSend({ name: nameTxt.trim(), email: emailTxt.trim() });
    });
    function doSend(sender) {
      if (state !== 'ready') return;
      const body = 'From: ' + sender.name + '\nEmail: ' + sender.email + '\n\nDear Kirti,\n\n' + text.trim();
      setState('loading'); sfx.feed(); say('Sending your letter.');
      sheet.style.setProperty('--feed', '-700px');       // the sheet is rolled out of the machine
      setTimeout(() => {
        sheet.classList.add('is-gone');
        env.classList.remove('go'); void env.getBoundingClientRect(); env.classList.add('go'); setTimeout(() => sfx.whoosh(), 1100);
        const note = document.getElementById('pflag');
        const finish = (ok, msg) => { setTimeout(() => { setState(ok ? 'sent' : 'ready'); note.textContent = msg; note.style.display = ''; say(ok ? 'Letter sent.' : 'The letter could not be sent.'); if (!ok) { sheet.classList.remove('is-gone'); sheet.style.setProperty('--feed', '0px'); } }, reduce ? 0 : 1500); };
        if (WEB3FORMS_KEY) {
          note.textContent = ''; 
          fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject: 'A letter from ' + sender.name + ' (portfolio typewriter)', from_name: sender.name, name: sender.name, email: sender.email, message: body }) })
            .then(r => r.json()).then(d => finish(!!d.success, d.success ? 'Your letter is on its way to Kirti.' : 'Sorry, the letter could not be sent. Please try again.'))
            .catch(() => finish(false, 'Sorry, the letter could not be sent. Please check your connection and try again.'));
        } else {
          const url = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(SEND_TO) + '&su=' + encodeURIComponent('A letter from ' + sender.name) + '&body=' + encodeURIComponent(body);
          const w = window.open(url, '_blank', 'noopener'); if (!w) location.href = 'mailto:' + SEND_TO + '?subject=' + encodeURIComponent('A letter from your portfolio') + '&body=' + encodeURIComponent(body);
          finish(true, 'Gmail opened in a new tab with your letter. Press Send there to deliver it.');
        }
      }, reduce ? 0 : 600);
    }

    /* ---------- typing input ---------- */
    let inView = false;
    new IntersectionObserver(es => { inView = es.some(e => e.isIntersecting); }, { threshold: .15 }).observe(sec);
    function editable(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }
    addEventListener('keydown', e => {
      if (state !== 'ready' || !inView || document.querySelector('.resume-modal:not([hidden])') || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (e.target === tin) return;                       // phones: handled by the beforeinput / input events below
      if (editable(e.target)) return;
      if (e.target.closest && e.target.closest('.tw-actions')) return;      // Enter / Space on Send, Write again or sound activate that button
      if (e.key === 'Enter') { e.preventDefault(); typeChar('\n'); }
      else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
      else if (e.key.length === 1) { e.preventDefault(); typeChar(e.key); }
    });
    // phones: the hidden textarea receives the characters; they are typed onto the paper and the textarea is emptied again
    tin.addEventListener('beforeinput', e => {
      if (state !== 'ready') return;
      if (e.inputType === 'deleteContentBackward') { e.preventDefault(); backspace(); }
      else if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); typeChar('\n'); }
      else if (e.inputType === 'insertText' && e.data && !e.isComposing) { e.preventDefault(); e.data.split('').forEach(typeChar); }
    });
    tin.addEventListener('input', () => {
      const v = tin.value; tin.value = '';
      if (state !== 'ready' || !v) return;
      v.split('').forEach(c => typeChar(c === '\r' ? '\n' : c));
    });
    tin.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); typeChar('\n'); } });
    wrap.addEventListener('click', () => { if (coarse && (state === 'ready')) tin.focus({ preventScroll: true }); });

    setState('idle'); render();
    document.fonts && document.fonts.ready.then(() => { measure(); render(); });
    window.__tw = { get text() { return text; }, get name() { return nameTxt; }, get email() { return emailTxt; }, get field() { return field; }, get state() { return state; }, type: typeChar };   // handy for testing
  })();

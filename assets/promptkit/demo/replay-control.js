/* Loaded first in every walkthrough. It puts the page's clock behind a pause switch, so a parent page can
   freeze and resume the animation (timers, intervals, animation frames, transitions) without touching the demo's own code. */
(function () {
  var paused = false, offset = 0, pausedAt = 0;
  var realNow = performance.now.bind(performance), rawSet = window.setTimeout.bind(window), rawClear = window.clearTimeout.bind(window);
  var rawRAF = window.requestAnimationFrame.bind(window), rawCAF = window.cancelAnimationFrame.bind(window);

  performance.now = function () { return (paused ? pausedAt : realNow()) - offset; };

  var timers = {}, tid = 0;
  function arm(t) {
    t.start = realNow();
    t.h = rawSet(function () {
      if (t.every) { t.left = t.delay; arm(t); } else { delete timers[t.id]; }
      t.cb.apply(window, t.args);
    }, t.left);
  }
  function make(every) {
    return function (cb, delay) {
      var t = { id: ++tid, cb: typeof cb === 'function' ? cb : new Function(String(cb)), delay: +delay || 0, left: +delay || 0, every: every, args: [].slice.call(arguments, 2) };
      timers[t.id] = t; if (!paused) arm(t); return t.id;
    };
  }
  window.setTimeout = make(false); window.setInterval = make(true);
  window.clearTimeout = window.clearInterval = function (id) { var t = timers[id]; if (t) { rawClear(t.h); delete timers[id]; } };

  var frames = {}, fid = 0, held = [];
  window.requestAnimationFrame = function (cb) {
    var id = ++fid;
    frames[id] = rawRAF(function (ts) { delete frames[id]; if (paused) held.push([id, cb]); else cb(ts - offset); });
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    if (frames[id]) { rawCAF(frames[id]); delete frames[id]; }
    held = held.filter(function (h) { return h[0] !== id; });
  };

  function pause() {
    if (paused) return; paused = true; pausedAt = realNow();
    Object.keys(timers).forEach(function (k) { var t = timers[k]; rawClear(t.h); t.left = Math.max(0, t.left - (pausedAt - t.start)); });
    if (document.getAnimations) document.getAnimations().forEach(function (a) { try { a.pause(); } catch (e) {} });
  }
  function resume() {
    if (!paused) return; offset += realNow() - pausedAt; paused = false;
    Object.keys(timers).forEach(function (k) { arm(timers[k]); });
    var h = held; held = []; h.forEach(function (x) { window.requestAnimationFrame(x[1]); });
    if (document.getAnimations) document.getAnimations().forEach(function (a) { try { if (a.playState === 'paused') a.play(); } catch (e) {} });
  }

  window.addEventListener('message', function (event) {
    if (event.origin !== location.origin || event.source !== parent) return;
    var type = event.data && event.data.type;
    if (type === 'promptkit-replay') { resume(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true })); }
    else if (type === 'promptkit-pause') pause();
    else if (type === 'promptkit-resume') resume();
  });
})();

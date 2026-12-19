// Phone tab bar: keep it glued to the bottom edge of what you can actually see.
// On Android Chrome the layout viewport and the visible area can differ while the address bar / toolbar slides or the page settles,
// which made a plain `position: fixed; bottom` bar drift down. This measures the gap and lifts the bar by exactly that much.
(function () {
  var bar = document.querySelector('.nav__links'), vv = window.visualViewport;
  if (!bar || !vv) return;
  var mq = matchMedia('(max-width: 700px)'), raf = 0, last = -1, baseH = vv.height, kbOpen = false;
  function sync() {
    raf = 0;
    var shift = 0;
    if (mq.matches && Math.abs(vv.scale - 1) < 0.02) {            // not while pinch-zoomed
      var layoutH = document.documentElement.clientHeight;
      shift = Math.round(Math.max(0, layoutH - (vv.height + vv.offsetTop)));
    }
    if (shift !== last) { last = shift; bar.style.setProperty('--vvshift', shift + 'px'); }
    // on-screen keyboard: while a text field is being typed into and the visible area has shrunk, the bar is hidden (it would ride up above the keys)
    var a = document.activeElement, typing = !!(a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' || a.isContentEditable));
    if (!typing || Math.abs(vv.scale - 1) > 0.02) baseH = Math.max(baseH, vv.height);
    var kb = mq.matches && typing && vv.height < baseH - 80;
    if (kb !== kbOpen) { kbOpen = kb; document.documentElement.classList.toggle('kb-open', kb); dispatchEvent(new Event('resize')); }
  }
  function queue() { if (!raf) raf = requestAnimationFrame(sync); }
  vv.addEventListener('resize', queue); vv.addEventListener('scroll', queue);
  addEventListener('resize', queue); addEventListener('scroll', queue, { passive: true }); addEventListener('orientationchange', queue);
  document.addEventListener('focusin', queue); document.addEventListener('focusout', function () { setTimeout(queue, 60); });
  document.addEventListener('visibilitychange', queue); addEventListener('load', queue);
  sync();
})();

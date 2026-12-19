// Phone tab bar: keep it glued to the bottom edge of what you can actually see.
// On Android Chrome the layout viewport and the visible area can differ while the address bar / toolbar slides or the page settles,
// which made a plain `position: fixed; bottom` bar drift down. This measures the gap and lifts the bar by exactly that much.
(function () {
  var bar = document.querySelector('.nav__links'), vv = window.visualViewport;
  if (!bar || !vv) return;
  var mq = matchMedia('(max-width: 700px)'), raf = 0, last = -1;
  function sync() {
    raf = 0;
    var shift = 0;
    if (mq.matches && Math.abs(vv.scale - 1) < 0.02) {            // not while pinch-zoomed
      var layoutH = document.documentElement.clientHeight;
      shift = Math.round(Math.max(0, layoutH - (vv.height + vv.offsetTop)));
    }
    if (shift !== last) { last = shift; bar.style.setProperty('--vvshift', shift + 'px'); }
  }
  function queue() { if (!raf) raf = requestAnimationFrame(sync); }
  vv.addEventListener('resize', queue); vv.addEventListener('scroll', queue);
  addEventListener('resize', queue); addEventListener('scroll', queue, { passive: true }); addEventListener('orientationchange', queue);
  document.addEventListener('visibilitychange', queue); addEventListener('load', queue);
  sync();
})();

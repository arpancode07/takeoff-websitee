// Looping videos (Animation 1 in the phone, Animation 2 above the airports heading).
// They play only when allowed (ready), on screen, and not paused by the visitor.
// Reduced motion: they start paused on their first frame; the button plays them.
window.Videos = (() => {
  const state = {};
  const reduce = Motion.reduce;

  function label(s) {
    const paused = s.userPaused;
    s.btn && s.btn.classList.toggle('is-paused', paused);
    s.btn && s.btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  }
  function sync(id) {
    const s = state[id];
    const want = s.ready && !s.userPaused && s.visible && !document.hidden;
    if (want && s.el.paused) { const p = s.el.play(); if (p && p.catch) p.catch(() => {}); }
    if (!want && !s.el.paused) s.el.pause();
    label(s);
  }

  document.querySelectorAll('video').forEach(el => {
    const s = state[el.id] = { el, ready: false, userPaused: reduce, visible: false, btn: document.querySelector(`.vid-toggle[data-video="${el.id}"]`) };
    el.muted = true;                    // autoplay needs muted; the clips have no sound
    if (s.btn) s.btn.addEventListener('click', () => { s.userPaused = !s.userPaused; s.ready = true; sync(el.id); });
    new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; sync(el.id); }, { threshold: .05 }).observe(el);
    label(s);
  });
  document.addEventListener('visibilitychange', () => Object.keys(state).forEach(sync));

  return {
    ready(id) { if (state[id]) { state[id].ready = true; sync(id); } },
  };
})();
// Animation 2 can start as soon as it scrolls into view.
Videos.ready('airportVideo');

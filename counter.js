// Where it works: the airport count runs 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20+ the first time
// the figure comes into view (once only). The steps come quickly and ease off a little towards
// the end (20 is reached about 1 s after the start); each new number lifts in by a few pixels,
// and on 20 the "+" appears and the figure gives a short upward pop. The airport picture and
// "Airports across India" never move: only the number itself is transformed.
// Without JavaScript, or with reduced motion, it simply reads 20+.
(() => {
  const { S, tune, step, after, reduce } = Motion;
  const num = document.querySelector('.stat-num');
  if (!num || reduce || !('IntersectionObserver' in window)) return;
  const FROM = 13, TO = 20;
  const GAPS = [.09, .1, .115, .13, .15, .175, .21];   // s before 14, 15 ... 20: 0.97 s in all
  const BOX = 154;                                      // .stat-num width in layout px

  num.innerHTML = '<span class="stat-n">' + FROM + '</span><span class="stat-plus">+</span>';
  const n = num.firstChild, plus = num.lastChild;
  const Y = S(0); tune(Y, 300, 19);     // vertical offset (px): each number lifts in; the pop on 20
  const K = S(1); tune(K, 300, 16);     // scale: the pop on 20
  const P = S(0); tune(P, 260, 28);     // the "+": 0 hidden, 1 shown
  let running = false, finished = false, last = '';

  function show(v) {
    n.textContent = v;
    if (v < TO) { Y.x = 4; return; }      // rise in from 4px lower
    P.t = 1;                              // "+" fades and grows in, the digits slide to centre
    Y.v = -150; K.v = 1.5;                // short upward pop with a touch of scale
  }

  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    running = true;
    let t = 0;
    GAPS.forEach((g, i) => { t += g; after(t, () => show(FROM + i + 1)); });
    after(t + 1.2, () => { finished = true; });
  }, { threshold: .6 });
  io.observe(num);

  Motion.register({
    frame(dt) { if (running) { step(Y, dt); step(K, dt); step(P, dt); } },
    render() {
      const key = Y.x.toFixed(2) + K.x.toFixed(4) + P.x.toFixed(3) + n.textContent;
      if (key === last) return;
      last = key;
      // while the "+" is hidden it still takes its place, so shift the digits to stay centred
      const pw = plus.offsetWidth / num.offsetWidth * BOX;
      const p = Math.min(1, Math.max(0, P.x));
      n.style.transform = p > .999 ? '' : `translateX(${(pw / 2 * (1 - p)).toFixed(2)}px)`;
      plus.style.opacity = p > .999 ? '' : p.toFixed(3);
      plus.style.transform = p > .999 ? '' : `scale(${(.5 + .5 * p).toFixed(3)})`;
      const still = Math.abs(Y.x) < .01 && Math.abs(K.x - 1) < .0005;
      num.style.transform = still ? '' : `translate3d(0,${Y.x.toFixed(2)}px,0) scale(${K.x.toFixed(4)})`;
      if (finished && still && p > .999) running = false;
    },
  });
})();

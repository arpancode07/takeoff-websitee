// Spring engine, adapted from the designbookmark motion source (shared/motion.js).
// Same model and numbers: semi-implicit Euler springs, dt capped at 1/30 s,
// 4 sub-steps per frame, sim-time timers, one requestAnimationFrame loop.
// With reduced motion, tune() critically damps every spring (no overshoot).
window.Motion = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = (x, k = 400, c = 30) => ({ x, v: 0, t: x, k, c });
  const tune = (s, k, c) => { s.k = k; s.c = reduce ? 2 * Math.sqrt(k) : c; };
  const step = (s, dt) => { const a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const timers = [];
  const after = (sec, fn) => { const t = { t: sec, fn }; timers.push(t); return t; };
  const cancel = t => { const i = timers.indexOf(t); if (i > -1) timers.splice(i, 1); };

  const comps = [];
  let last = performance.now();
  function tick(dt) {
    for (let i = timers.length - 1; i >= 0; i--) {
      if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
    }
    const sub = 4;
    for (let k = 0; k < sub; k++) comps.forEach(c => c.frame && c.frame(dt / sub));
    comps.forEach(c => c.render && c.render(dt));
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    tick(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // For tests and exports: run the simulation forward by `sec` seconds at 60 fps.
  const advance = sec => { for (let t = 0; t < sec; t += 1 / 60) tick(1 / 60); };

  return { S, tune, step, clamp, after, cancel, reduce, advance, register: c => comps.push(c) };
})();

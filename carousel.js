// Where it works: the three overlapping airport photos rotate about once a second.
// The front photo slides to the back (behind the others), the middle one comes to
// the front and the back one moves to the middle. Sizes and offsets stay as designed.
// Pauses off screen and on hover; click a photo to bring it forward.
// Reduced motion: no automatic rotation (click still works, without sliding).
(() => {
  const stack = document.getElementById('stack');
  if (!stack) return;
  const frames = [...stack.querySelectorAll('.frame')];
  const reduce = Motion.reduce;
  const PERIOD = 1250;                  // ms between moves (0.7 s slide + a short rest)
  let order = [0, 1, 2];                // order[slot] = frame index; slot 2 is the front
  let visible = false, hover = false, timer = null;

  function apply() {
    order.forEach((fi, slot) => {
      frames[fi].dataset.slot = slot;
      frames[fi].setAttribute('aria-hidden', slot === 2 ? 'false' : 'true');
    });
  }
  function cycle() {
    const front = order[2];
    order = [front, order[0], order[1]];
    const f = frames[front];
    f.classList.remove('to-back'); void f.offsetWidth; f.classList.add('to-back');
    apply();
  }
  function bringToFront(fi) {
    let guard = 0;
    while (order[2] !== fi && guard++ < 3) cycle();
  }
  function run() {
    clearInterval(timer); timer = null;
    if (!reduce && visible && !hover && !document.hidden) timer = setInterval(cycle, PERIOD);
  }

  frames.forEach((f, i) => f.addEventListener('click', () => { if (order[2] !== i) { bringToFront(i); run(); } }));
  stack.addEventListener('mouseenter', () => { hover = true; run(); });
  stack.addEventListener('mouseleave', () => { hover = false; run(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { threshold: .2 }).observe(stack);
  document.addEventListener('visibilitychange', run);
  frames.forEach(f => f.addEventListener('animationend', () => f.classList.remove('to-back')));
  apply();

  // ---- Fan (designbookmark "Fan Cards", same springs: fan S(0,220,18); per photo lift
  // S(0,420,20) and scale S(1,420,22)). While the pointer is over the stack (the rotation is
  // paused then) the photos open like a hand of cards, so more of the two behind can be seen,
  // and the photo under the pointer lifts to the front. At rest the stack is exactly as designed.
  // The heading sits close on the right, so the stack opens to the left. Uses the individual
  // translate / rotate / scale properties, so the slot slide (transform) keeps working.
  if (reduce) return;
  const { S, step } = Motion;
  const f = S(0, 220, 18);
  const lift = frames.map(() => S(0, 420, 20));
  const sc = frames.map(() => S(1, 420, 22));
  const pos = frames.map(fr => S(+fr.dataset.slot, 220, 18));    // slot, eased when photos swap
  const FAN = [{ x: -64, r: -6, y: 10 }, { x: -30, r: -2.5, y: 3 }, { x: 4, r: 2, y: 0 }];   // per slot, fully open
  const H = 389, LIFT = -14, GROW = 1.04;
  const RAD = Math.PI / 180;
  let hot = -1, resting = true;

  stack.addEventListener('pointerenter', () => { f.t = 1; });
  stack.addEventListener('pointerleave', () => { f.t = 0; hot = -1; });
  frames.forEach((fr, i) => fr.addEventListener('pointerenter', () => { if (f.t === 1) hot = i; }));

  const at = s => {                                   // FAN at a fractional slot
    const a = Math.max(0, Math.min(1, Math.floor(s))), u = Math.max(0, Math.min(1, s - a));
    const p = FAN[a], q = FAN[Math.min(2, a + 1)];
    return { x: p.x + (q.x - p.x) * u, r: p.r + (q.r - p.r) * u, y: p.y + (q.y - p.y) * u };
  };
  Motion.register({
    frame(dt) {
      step(f, dt);
      frames.forEach((fr, i) => {
        pos[i].t = +fr.dataset.slot;
        lift[i].t = hot === i ? LIFT : 0;
        sc[i].t = hot === i ? GROW : 1;
        step(pos[i], dt); step(lift[i], dt); step(sc[i], dt);
      });
    },
    render() {
      const still = Math.abs(f.x) < .001 && Math.abs(f.v) < .001 && hot < 0 &&
        lift.every(s => Math.abs(s.x) < .01 && Math.abs(s.v) < .01) && sc.every(s => Math.abs(s.x - 1) < .0005 && Math.abs(s.v) < .001);
      if (still) {
        if (!resting) frames.forEach(fr => { fr.style.translate = fr.style.rotate = fr.style.scale = fr.style.zIndex = ''; });
        resting = true; return;
      }
      resting = false;
      frames.forEach((fr, i) => {
        const o = at(pos[i].x), k = f.x, s = sc[i].x;
        const r = o.r * k * RAD;
        // the slot offset (transform) sits inside rotate/scale: undo that, and turn about the
        // photo's bottom centre (like the reference) instead of its middle
        const m = getComputedStyle(fr).transform;
        const sx = m && m !== 'none' ? parseFloat(m.split(',')[4]) || 0 : 0;
        const tx = o.x * k + sx - s * sx * Math.cos(r) + (H / 2) * Math.sin(r);
        const ty = o.y * k - s * sx * Math.sin(r) + (H / 2) * (1 - Math.cos(r)) + lift[i].x;
        fr.style.translate = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;
        fr.style.rotate = `${(o.r * k).toFixed(3)}deg`;
        fr.style.scale = s.toFixed(4);
        fr.style.zIndex = hot === i ? '5' : '';
      });
    },
  });
})();

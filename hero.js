// Hero motion
// 1. The phone rises from below into place (critically damped spring, no wobble),
//    then stays still; Animation 1 starts playing inside it once it has landed.
// 2. The six yellow benefit labels wait hidden behind the phone. About a second after
//    the phone has landed they slide out from behind it, one after another, and settle
//    on their positions (spaced so the offer cards the video pops out have room), then
//    float very gently in place.
// 3. The airplane crosses the sky slowly (right to left: the artwork faces left)
//    and flies faster while the page is being scrolled.
(() => {
  const { S, tune, step, clamp, after, reduce } = Motion;
  const phone = document.getElementById('heroPhone');
  const plane = document.getElementById('heroPlane');
  const hero = document.getElementById('hero');
  const pills = [...document.querySelectorAll('.hpill')];

  // ---------- phone ----------
  const P = S(1); tune(P, 110, 21);            // 1 = below the fold, 0 = in place
  const RISE = 560;
  // ---------- pills ----------
  const PHONE_C = { x: 630.97 + 79.74 + 304.34 / 2, y: 608 + 619 / 2 };   // centre of the phone body
  const geo = pills.map(p => {
    const cs = p.style;
    const x = parseFloat(cs.getPropertyValue('--x')), y = parseFloat(cs.getPropertyValue('--y')), w = parseFloat(cs.getPropertyValue('--w'));
    return { dx: PHONE_C.x - (x + w / 2), dy: PHONE_C.y - (y + 28) };
  });
  const Q = pills.map(() => { const s = S(0); tune(s, 210, 21); return s; });
  const ORDER = [0, 3, 1, 4, 2, 5];            // latte, uber, snack, brownie, Delhi, Mumbai
  const PILL_WAIT = 1;                          // s between the phone landing and the first label
  // once settled, each label floats very gently: about 4px up/down and 1.5px sideways over
  // roughly 6.5 s, each on its own rate and phase so they never move in step
  const FLOAT = { ay: 4, ax: 1.5, w: 2 * Math.PI / 6.5, rate: [1, .9, 1.08, .94, 1.04, .87], ph: [0, 2.1, 4.2, 1.1, 3.3, 5.2] };
  const doneAt = pills.map(() => 0);
  let landed = false, phoneDone = false;

  if (reduce) {
    P.x = P.t = 0; Q.forEach(s => { s.x = s.t = 1; });
    landed = true;
    Videos.ready('phoneVideo');
  } else {
    after(.35, () => { P.t = 0; });
  }

  // ---------- plane ----------
  const BASE = 70;                              // px per second at rest
  const V = S(BASE); tune(V, 9, 6);             // smooth speed changes
  let px = 162, time = 0;
  const yAt = x => x > 162 ? 421 + (x - 162) * .11 : 421 + (x - 162) * .16;   // climbs as it heads left

  Motion.register({
    frame(dt) {
      step(P, dt);
      Q.forEach(s => step(s, dt));
      if (!landed && Math.abs(P.x) < .01 && Math.abs(P.v) < .05) {
        landed = true;
        Videos.ready('phoneVideo');
        after(PILL_WAIT, () => ORDER.forEach((i, k) => after(k * .085, () => { Q[i].t = 1; })));
      }

      if (!reduce) {
        time += dt;
        V.t = BASE * (1 + Math.min(5, Page.speed / 240));
        step(V, dt);
        px -= V.x * dt;
        if (px < -480) px = 1800;
      }
    },
    render() {
      if (scrollY > hero.getBoundingClientRect().height * Page.z() + 50 && landed) return;   // off screen
      if (!phoneDone) {
        if (landed) { phone.style.transform = 'none'; phone.style.opacity = '1'; phoneDone = true; }
        else {
          phone.style.transform = `translate3d(0,${(P.x * RISE).toFixed(2)}px,0)`;
          phone.style.opacity = clamp(1 - P.x * 1.15, 0, 1).toFixed(3);
        }
      }
      pills.forEach((p, i) => {
        const q = Q[i].x;
        if (q === 1 && p.dataset.done) {
          if (reduce) return;
          // settled: a slow, gentle float (fades in over ~1.4 s so it never jumps)
          const r = clamp((time - doneAt[i]) / 1.4, 0, 1), e = r * r * (3 - 2 * r);
          const t = time * FLOAT.w * FLOAT.rate[i] + FLOAT.ph[i];
          const fx = Math.cos(t * .8) * FLOAT.ax * e, fy = Math.sin(t) * FLOAT.ay * e;
          p.style.transform = `translate3d(${fx.toFixed(2)}px,${fy.toFixed(2)}px,0)`;
          return;
        }
        const k = 1 - q;
        p.style.transform = `translate3d(${(geo[i].dx * k).toFixed(2)}px,${(geo[i].dy * k).toFixed(2)}px,0) scale(${(.6 + .4 * q).toFixed(4)})`;
        p.style.opacity = clamp(q * 3, 0, 1).toFixed(3);   // turns opaque while still behind the phone
        if (Math.abs(q - 1) < .001 && Math.abs(Q[i].v) < .01) { Q[i].x = 1; p.style.transform = 'none'; p.style.opacity = '1'; p.dataset.done = 1; doneAt[i] = time; }
      });
      if (!reduce) {
        const y = yAt(px) + Math.sin(time * 1.15) * 4;
        plane.style.transform = `translate3d(${px.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      }
    },
  });
})();

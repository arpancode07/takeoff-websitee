// Hero sky
// 1. The clouds sway very slowly. Each moves on two long, unrelated sine waves, so the drift
//    never reads as a loop (about 5-10 px a second at most), and they sit a little deeper
//    than the page while it scrolls.
// 2. The cloud bank under the phone does not stop at the bottom of the hero: a copy of it in
//    .after-hero (same place, same motion) carries on below, and the whole bank fades out
//    gradually as the "What is TAKEOFF" section comes up under the nav.
// Reduced motion: no sway and no depth; the bank still fades as the page scrolls.
(() => {
  const { clamp, reduce } = Motion;
  const cloudA = document.getElementById('cloudA');
  const cloudB = document.getElementById('cloudB');
  const strip = document.getElementById('cloudStrip');
  const carry = document.getElementById('cloudCarry');
  const overview = document.querySelector('.overview');
  if (!strip) return;

  const TAU = Math.PI * 2;
  const wave = (t, amp, period) => amp * Math.sin(TAU * t / period);
  const BANK = .9;                       // the bank's opacity in the approved design
  const FADE_FROM = 380;                 // page y (1728 layout px) where the bank starts to thin out
  let t = 0;
  const last = new Map();
  const set = (el, prop, v) => { if (el && last.get(el.id + prop) !== v) { last.set(el.id + prop, v); el.style[prop] = v; } };

  Motion.register({
    frame(dt) { if (!reduce) t += dt; },
    render() {
      const y = Page.pageY();
      const fadeTo = (overview ? Page.pageTop(overview) : 1462) - 130;   // done when the section sits under the nav
      if (y > fadeTo + 900 && last.get('done')) return;                  // long gone: nothing to update
      last.set('done', y > fadeTo + 900);

      const p = clamp((y - FADE_FROM) / (fadeTo - FADE_FROM), 0, 1);
      const bank = (BANK * (1 + Math.cos(Math.PI * p)) / 2).toFixed(3);   // .9 -> 0, eased at both ends
      set(strip, 'opacity', bank);
      set(carry, 'opacity', bank);
      if (reduce) return;

      const depth = Math.min(y, 2000);
      const ax = wave(t, 64, 58) + wave(t, 22, 23), ay = wave(t, 9, 41) + depth * .16;
      const bx = wave(t, -56, 66) + wave(t, 18, 27), by = wave(t, 8, 47) + depth * .16;
      const sx = wave(t, 22, 80) + wave(t, 8, 33), sy = wave(t, 3, 37) + depth * .08;
      set(cloudA, 'transform', `translate3d(${ax.toFixed(2)}px,${ay.toFixed(2)}px,0)`);
      set(cloudB, 'transform', `translate3d(${bx.toFixed(2)}px,${by.toFixed(2)}px,0)`);
      const bankMove = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0)`;
      set(strip, 'transform', bankMove);
      set(carry, 'transform', bankMove);
    },
  });
})();

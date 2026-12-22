// Tab Pill (sticky dark nav)
// Adapted from the designbookmark "Tab Pill" source with the same springs: two edge
// springs A and B, S(0); moving forward B is tuned (620,40) and A (170,19), moving
// back the other way round, so the pill stretches toward the new tab, then pulls
// its tail in. Here the active tab follows the section on screen instead of a timer.
(() => {
  const { S, step, tune, clamp } = Motion;
  const pill = document.getElementById('tabPill');
  const tabs = [...document.querySelectorAll('#tabs .tab')];
  if (!pill || !tabs.length) return;

  const PAD = 4;                         // pill reaches 4px past the tab (Figma: 162px pill, 154px tab)
  const A = S(0), B = S(0), O = S(0); tune(O, 300, 30);
  let cur = -1, lockId = null, lockUntil = 0;
  const now = () => performance.now() / 1000;   // the click lock runs on wall-clock time

  function pick(i, snap) {
    if (i < 0) {
      O.t = 0; cur = -1;
      tabs.forEach(t => t.removeAttribute('aria-current'));
      return;
    }
    const hidden = O.x < .05 || cur < 0;
    const dir = i > cur ? 1 : -1;
    cur = i;
    tabs.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    const el = tabs[i];
    A.t = el.offsetLeft - PAD; B.t = el.offsetLeft + el.offsetWidth + PAD;
    if (dir > 0) { tune(B, 620, 40); tune(A, 170, 19); } else { tune(A, 620, 40); tune(B, 170, 19); }
    O.t = 1;
    if (snap || hidden) { A.x = A.t; B.x = B.t; A.v = B.v = 0; }
  }
  const indexOf = id => tabs.findIndex(t => t.dataset.section === id);

  // a click moves the pill at once; scroll tracking waits until the page arrives
  Page.onGo(id => {
    const i = indexOf(id);
    if (i > -1) { lockId = id; lockUntil = now() + 1.6; pick(i); }
  });
  Page.onSection(id => {
    if (lockId && now() < lockUntil && id !== lockId) return;
    lockId = null;
    pick(id ? indexOf(id) : -1);
  });

  Motion.register({
    frame(dt) { step(A, dt); step(B, dt); step(O, dt);
      if (lockId && now() >= lockUntil) { lockId = null; const i = Page.section ? indexOf(Page.section) : -1; if (i !== cur) pick(i); } },
    render() {
      pill.style.transform = `translateX(${A.x.toFixed(2)}px)`;
      pill.style.width = Math.max(0, B.x - A.x).toFixed(2) + 'px';
      pill.style.opacity = clamp(O.x, 0, 1).toFixed(3);
    },
  });
  addEventListener('resize', () => { if (cur > -1) pick(cur, true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (cur > -1) pick(cur, true); });
})();

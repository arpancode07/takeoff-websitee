// Your airport. Your terminal. Your offers.: the six terminal labels take turns.
// The three highlighted in the design (DEL T3, BLR T1, BOM T2) hand the highlight to the other
// three (GOI, HYD, JAI) after a second, and back again, every second, while the section is on
// screen. The colour, opacity and dot changes are CSS transitions (.ap in sections.css).
// With reduced motion the first three simply stay highlighted.
(() => {
  const { after, cancel, reduce } = Motion;
  const aps = [...document.querySelectorAll('.cov-pills .ap')];
  const box = document.querySelector('.coverage');
  if (!aps.length || !box || reduce || !('IntersectionObserver' in window)) return;
  const first = aps.filter(a => a.classList.contains('on'));
  const second = aps.filter(a => !a.classList.contains('on'));
  const HOLD = 1;                              // seconds each group stays highlighted
  let flipped = false, timer = null, visible = false;

  function swap() {
    flipped = !flipped;
    first.forEach(a => a.classList.toggle('on', !flipped));
    second.forEach(a => a.classList.toggle('on', flipped));
    timer = visible ? after(HOLD, swap) : null;
  }
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !timer) timer = after(HOLD, swap);
    if (!visible && timer) { cancel(timer); timer = null; }
  }, { threshold: .15 }).observe(box);
})();

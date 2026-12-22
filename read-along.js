// Read Along (hero headline)
// Adapted from the designbookmark "Read Along" source with the same springs:
// edges L/R S(0,520,40), vertical Y S(0,600,48), opacity O S(0,300,30); the edge in
// front of the move is tuned (520,40), the one behind (210,26), so the pill stretches.
// TAKEOFF changes: the moving highlight is the approved design's yellow marker band (the
// lower part of the line, 58% to 94% of the text box, square ends, 6px past the words),
// and the last word holds on "airport experience." (exactly the approved highlight)
// before it loops.
(() => {
  const { S, tune, step, clamp, reduce } = Motion;
  const read = document.getElementById('read');
  const pill = document.getElementById('readPill');
  const text = document.getElementById('readText');
  if (!read || reduce) return;          // reduced motion keeps the static highlight

  const LINES = [['Your', 'journey', 'deserves', 'a'], ['better', 'airport', 'experience.']];
  const PAD = 6;                        // px the band reaches past each side of a word
  const BAND_TOP = .58, BAND_H = .36;   // of the word's text box, as in the approved design
  const HOLD_FROM = 5;                  // on the last word the pill also covers "airport"

  text.textContent = '';
  const words = [];
  LINES.forEach((line, li) => {
    line.forEach((w, i) => {
      const el = document.createElement('span');
      el.className = 'w';
      el.textContent = w;
      const idx = words.length;
      el.addEventListener('click', () => { at = idx; wait = idx === words.length - 1 ? 1.8 : dwell(idx); show(); });
      text.appendChild(el);
      if (i < line.length - 1) text.append(' ');
      words.push(el);
    });
    if (li < LINES.length - 1) text.appendChild(document.createElement('br'));
  });
  read.classList.add('is-live');

  const L = S(0, 520, 40), R = S(0, 520, 40), Y = S(0, 600, 48), O = S(0, 300, 30);
  let at = -1, wait = .7, lineTop = null;
  const dwell = i => .2 + words[i].textContent.length * .035;
  function box(i) {
    const el = words[i];
    pill.style.height = (el.offsetHeight * BAND_H).toFixed(2) + 'px';
    return { l: el.offsetLeft - PAD, r: el.offsetLeft + el.offsetWidth + PAD, top: el.offsetTop + el.offsetHeight * BAND_TOP };
  }

  function show() {
    words.forEach((w, k) => {
      w.classList.toggle('past', k < at);
      w.classList.toggle('now', k === at || (at === words.length - 1 && k >= HOLD_FROM));
    });
    if (at < 0) { O.t = 0; return; }
    const b = box(at);
    if (at === words.length - 1) b.l = box(HOLD_FROM).l;   // hold on "airport experience."
    O.t = 1;
    const forward = b.l >= L.t;
    if (lineTop === null || Math.abs(b.top - lineTop) > 2 || O.x < .05) {
      // new line (or first word): open up from the word's left edge, no slide across the text
      L.x = L.t = b.l; R.x = b.l; Y.x = Y.t = b.top;
    }
    lineTop = b.top;
    tune(forward ? R : L, 520, 40);    // the edge in front of the move is quick
    tune(forward ? L : R, 210, 26);    // the edge behind it lags, so the pill stretches
    L.t = b.l; R.t = b.r; Y.t = b.top;
  }

  // keep the pill on its word if the web font swaps in late
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (at >= 0) { const keep = at; at = keep; show(); L.x = L.t; R.x = R.t; Y.x = Y.t; } });

  Motion.register({
    frame(dt) {
      if ((wait -= dt) <= 0) {
        if (at === words.length - 1) { at = -1; lineTop = null; wait = 1.1; }
        else { at++; wait = at === words.length - 1 ? 1.8 : dwell(at); }
        show();
      }
      [L, R, Y, O].forEach(s => step(s, dt));
    },
    render() {
      const w = Math.max(0, R.x - L.x);
      pill.style.transform = `translate(${L.x.toFixed(2)}px,${Y.x.toFixed(2)}px)`;
      pill.style.width = w.toFixed(2) + 'px';
      pill.style.opacity = clamp(O.x, 0, 1).toFixed(3);
    },
  });
})();

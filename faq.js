// FAQ: three categories. The navy highlight slides behind the chosen category (same
// two-edge springs as the Tab Pill), the questions swap for that category, and each
// question opens and closes with a height transition (plus turns into minus).
(() => {
  const { S, step, tune } = Motion;
  const cats = [...document.querySelectorAll('.faq-cat')];
  const pill = document.getElementById('faqCatPill');
  const list = document.getElementById('faqList');
  if (!list || !cats.length) return;

  // Answers use only facts already on the page.
  const DATA = {
    pass: [
      ['When does the 24 hours start?', 'Activate your pass in the app before your journey. The 24-hour timer starts when you activate it.'],
      ['Where do I buy the pass?', 'In the TAKEOFF app. Scan the QR code on this page to open the App Store or Google Play on your phone.'],
      ['Is there a minimum spend?', 'No. Activate before you fly and redeem inside the terminal, with no minimum spend.'],
      ['Which partners are available?', 'Starbucks, Cococart and Smoor for food and drink, plus Uber Reserve and Uber Premier for airport rides. More offers are on the way.'],
    ],
    offers: [
      ['How do I redeem an offer?', 'Generate a code in the app and use it at participating outlets inside the terminal.'],
      ['Can I use offers at both airports?', 'Yes. Pick any 2 food and drink offers across your departure and arrival airports.'],
      ['Are there student or group discounts?', 'Yes. Contact our team to know more about student and group offers.'],
    ],
    airports: [
      ['Which airports are covered?', 'TAKEOFF works at 20+ airports across India. Offers unlock at your departure and arrival terminals.'],
      ['Which ride offers are included?', 'Uber Reserve gives 30% off a pre-booked airport ride, worth ₹150. Uber Premier gives 20% off a premium airport ride, worth ₹50.'],
      ['Which food and drink partners are there?', 'Starbucks, Cococart and Smoor. Choose from 6 treats, like a Short Latte, Any Snack or a Hot Brownie.'],
    ],
  };

  let uid = 0;
  function render(cat) {
    list.innerHTML = DATA[cat].map(([q, a], i) => {
      const id = 'qa' + (++uid);
      return `<div class="qa${i === 0 ? ' open' : ''}">` +
        `<button class="qa-q" type="button" aria-expanded="${i === 0}" aria-controls="${id}"><span class="qa-n">0${i + 1}</span><span class="qa-t">${q}</span><span class="qa-i" aria-hidden="true"></span></button>` +
        `<div class="qa-a" id="${id}" role="region"${i === 0 ? ' style="height:auto"' : ''}><p>${a}</p></div></div>`;
    }).join('');
  }

  // ---- accordion ----
  function setOpen(qa, open) {
    const a = qa.querySelector('.qa-a'), btn = qa.querySelector('.qa-q');
    const from = a.getBoundingClientRect().height / Page.z();
    qa.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    a.style.height = 'auto';
    const to = open ? a.scrollHeight : 0;
    a.style.height = from + 'px';
    void a.offsetHeight;
    a.style.height = to + 'px';
  }
  list.addEventListener('click', e => {
    const btn = e.target.closest('.qa-q');
    if (!btn) return;
    const qa = btn.parentElement, open = !qa.classList.contains('open');
    list.querySelectorAll('.qa.open').forEach(o => { if (o !== qa) setOpen(o, false); });
    setOpen(qa, open);
  });
  list.addEventListener('transitionend', e => {
    if (e.propertyName === 'height' && e.target.classList.contains('qa-a') && e.target.parentElement.classList.contains('open')) e.target.style.height = 'auto';
  });

  // ---- category highlight (two-edge springs) ----
  const A = S(0), B = S(0);
  let cur = 0, swapTimer = null;
  function place(i, snap) {
    const el = cats[i], dir = i > cur ? 1 : -1;
    A.t = el.offsetLeft; B.t = el.offsetLeft + el.offsetWidth;
    if (dir > 0) { tune(B, 620, 40); tune(A, 170, 19); } else { tune(A, 620, 40); tune(B, 170, 19); }
    if (snap) { A.x = A.t; B.x = B.t; A.v = B.v = 0; }
  }
  function choose(i, focus) {
    if (i === cur) return;
    place(i);
    cur = i;
    cats.forEach((c, k) => { c.setAttribute('aria-selected', k === i); c.tabIndex = k === i ? 0 : -1; });
    if (focus) cats[i].focus();
    clearTimeout(swapTimer);
    if (Motion.reduce) { render(cats[i].dataset.cat); return; }
    list.classList.add('out');
    swapTimer = setTimeout(() => { render(cats[i].dataset.cat); requestAnimationFrame(() => list.classList.remove('out')); }, 160);
  }
  cats.forEach((c, i) => {
    c.tabIndex = i === 0 ? 0 : -1;
    c.addEventListener('click', () => choose(i));
    c.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); choose((cur + (e.key === 'ArrowRight' ? 1 : cats.length - 1)) % cats.length, true); }
      if (e.key === 'Home') { e.preventDefault(); choose(0, true); }
      if (e.key === 'End') { e.preventDefault(); choose(cats.length - 1, true); }
    });
  });

  render('pass');
  place(0, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(cur, true));
  Motion.register({
    frame(dt) { step(A, dt); step(B, dt); },
    render() {
      pill.style.transform = `translateX(${A.x.toFixed(2)}px)`;
      pill.style.width = Math.max(0, B.x - A.x).toFixed(2) + 'px';
    },
  });
})();

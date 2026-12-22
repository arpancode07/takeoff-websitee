// Plan your route: two airport cards, both showing their offers from the start.
// - Each card's selector opens a terminal menu. Picking a terminal swaps that card's offers: the old
//   rows lift away, the card, the section and the ticket below ease to the new height, and the new
//   rows settle in one after another. A terminal already used by the other card can't be picked.
// - The swap button trades the two cards on a spring: the card heading for the departure slot passes
//   in front, the other dips behind it. Each card's DEPARTURE / ARRIVAL label changes as it crosses
//   the middle, and the ticket line follows ("From DEL to BOM").
(() => {
  const { S, tune, step, clamp, reduce } = Motion;
  const sec = document.getElementById('plan-your-route');
  const btn = document.getElementById('routeSwap');
  const legs = { del: document.getElementById('legDel'), bom: document.getElementById('legBom') };
  if (!sec || !btn || !legs.del || !legs.bom) return;

  // Offers and terminals. Brands, offers and prices are the ones in the approved design. Which
  // offers each terminal carries beyond DEL T1 and BOM T2 (the Figma pair) is a sample line-up:
  // replace TERMINALS with the live data when it is available.
  const OFFERS = {
    latte:     { brand: 'Starbucks', logo: 'starbucks', name: 'Short Latte', price: 360 },
    capp:      { brand: 'Starbucks', logo: 'starbucks', name: 'Short Cappuccino', price: 350 },
    snack:     { brand: 'Cococart', logo: 'cococart', name: 'Any Snack', price: 350 },
    choc:      { brand: 'Smoor', logo: 'smoor', name: 'Hot Chocolate', price: 150 },
    brownie:   { brand: 'Smoor', logo: 'smoor', name: 'Hot Brownie', price: 160 },
    croissant: { brand: 'Smoor', logo: 'smoor', name: 'Cappuccino & Croissant', price: 500 },
  };
  const TERMINALS = [
    { code: 'DEL T1', city: 'Delhi', ap: 'DEL', offers: ['latte', 'capp', 'snack'] },
    { code: 'DEL T3', city: 'Delhi', ap: 'DEL', offers: ['latte', 'capp', 'choc', 'croissant', 'snack'] },
    { code: 'BOM T2', city: 'Mumbai', ap: 'BOM', offers: ['choc', 'brownie', 'croissant', 'snack'] },
    { code: 'BLR T1', city: 'Bengaluru', ap: 'BLR', offers: ['capp', 'snack'] },
    { code: 'BLR T2', city: 'Bengaluru', ap: 'BLR', offers: ['latte', 'brownie', 'choc'] },
  ];
  const ROW = 73.98, PAD = 5.16;                       // one offer row + gap; the card's bottom padding
  const find = code => TERMINALS.find(t => t.code === code);
  const pick = { del: 'DEL T1', bom: 'BOM T2' };       // terminal shown on each card
  const other = key => (key === 'del' ? 'bom' : 'del');
  let bomDeparts = false;                              // after a swap the second card is the departure
  const role = key => ((key === 'bom') === bomDeparts ? 'Departure' : 'Arrival');

  const line = document.getElementById('routeLine');
  const from = line.querySelector('.rl-a'), to = line.querySelector('.rl-b');
  const esc = s => s.replace(/&/g, '&amp;');
  const rowHTML = (k, i) => {
    const o = OFFERS[k];
    return `<li class="lo" style="--i:${i}"><span class="lo-logo"><img src="assets/img/brand-${o.logo}.png" alt=""></span>` +
      `<span class="lo-brand">${o.brand}</span><b class="lo-name">${esc(o.name)}</b><span class="lo-worth">worth</span><b class="lo-price">₹${o.price}</b></li>`;
  };

  function names() {
    for (const key of ['del', 'bom']) {
      const t = find(pick[key]), r = role(key);
      legs[key].setAttribute('aria-label', `${r}: ${t.city}, ${t.code}`);
      legs[key].querySelector('.leg-sel').setAttribute('aria-label', `${r} terminal: ${t.city}, ${t.code}. Change terminal`);
      legs[key].querySelector('.leg-menu').setAttribute('aria-label', `${r} terminal`);
    }
  }
  function routeLine() {
    const dep = find(pick[bomDeparts ? 'bom' : 'del']), arr = find(pick[bomDeparts ? 'del' : 'bom']);
    if (from.textContent !== dep.ap) from.textContent = dep.ap;
    if (to.textContent !== arr.ap) to.textContent = arr.ap;
  }

  // show a card's terminal (animate: the rows swap over while the card eases to its new height)
  function show(key, animate) {
    const leg = legs[key], t = find(pick[key]);
    leg.querySelector('.leg-city').textContent = t.city;
    leg.querySelector('.leg-code').textContent = t.code;
    const pickEl = leg.querySelector('.leg-pick');
    pickEl.textContent = `Any 1 of ${t.offers.length}`;
    sec.style.setProperty(key === 'del' ? '--gd' : '--gb', (t.offers.length * ROW + PAD).toFixed(2) + 'px');
    const list = leg.querySelector('.leg-offers');
    const fill = () => {
      list.innerHTML = t.offers.map(rowHTML).join('');
      if (animate && !reduce) list.querySelectorAll('.lo').forEach(li => li.classList.add('in'));
    };
    clearTimeout(list._t);
    if (!animate || reduce) fill();
    else {
      const old = [...list.children];
      old.forEach((li, i) => { li.style.setProperty('--i', i); li.classList.remove('in'); li.classList.add('out'); });
      list._t = setTimeout(fill, 190 + old.length * 25);
      pickEl.classList.remove('pop'); void pickEl.offsetWidth; pickEl.classList.add('pop');
    }
    names(); routeLine();
  }

  // ---- terminal menus ----
  const TICK = '<svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="#fff93f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 5.2 4.6 8.2 10.5 1.8"/></svg>';
  let openKey = null, act = -1;
  const parts = key => ({ leg: legs[key], sel: legs[key].querySelector('.leg-sel'), menu: legs[key].querySelector('.leg-menu') });

  function openMenu(key) {
    if (openKey && openKey !== key) closeMenu(false);
    const { leg, sel, menu } = parts(key), taken = pick[other(key)];
    menu.innerHTML = TERMINALS.map((t, i) => {
      const off = t.code === taken;
      return `<li class="lm" role="option" id="${menu.id}-${i}" data-code="${t.code}" aria-selected="${t.code === pick[key]}"` +
        `${off ? ' aria-disabled="true"' : ''} style="--i:${i}"><b class="lm-code">${t.code}</b>` +
        `<span class="lm-city">${t.city}${off ? ' · ' + role(other(key)).toLowerCase() : ''}</span>` +
        `<span class="lm-n">${t.offers.length} offers</span><span class="lm-tick" aria-hidden="true">${TICK}</span></li>`;
    }).join('');
    menu.tabIndex = -1;
    clearTimeout(menu._t);
    menu.hidden = false; menu.classList.remove('off'); menu.classList.add('on');
    leg.classList.add('menu-open'); sel.setAttribute('aria-expanded', 'true');
    openKey = key;
    activate(TERMINALS.findIndex(t => t.code === pick[key]));
    menu.focus({ preventScroll: true });
  }
  function closeMenu(refocus) {
    if (!openKey) return;
    const { leg, sel, menu } = parts(openKey);
    openKey = null; act = -1;
    sel.setAttribute('aria-expanded', 'false');
    menu.removeAttribute('aria-activedescendant');
    menu.classList.remove('on'); menu.classList.add('off');
    menu._t = setTimeout(() => { menu.hidden = true; menu.classList.remove('off'); leg.classList.remove('menu-open'); }, reduce ? 0 : 180);
    if (refocus) sel.focus({ preventScroll: true });
  }
  function activate(i) {
    if (!openKey) return;
    const { menu } = parts(openKey), opts = [...menu.children];
    opts.forEach((o, k) => o.classList.toggle('act', k === i));
    act = i;
    if (opts[i]) menu.setAttribute('aria-activedescendant', opts[i].id);
  }
  function move(d) {
    const { menu } = parts(openKey), opts = [...menu.children];
    let i = act;
    for (let n = 0; n < opts.length; n++) {
      i = (i + d + opts.length) % opts.length;
      if (opts[i].getAttribute('aria-disabled') !== 'true') break;
    }
    activate(i);
  }
  function choose(li) {
    if (!li || li.getAttribute('aria-disabled') === 'true' || !openKey) return;
    const key = openKey, code = li.dataset.code;
    closeMenu(true);
    if (code !== pick[key]) { pick[key] = code; show(key, true); }
  }

  for (const key of ['del', 'bom']) {
    const { sel, menu } = parts(key);
    sel.addEventListener('click', () => (openKey === key ? closeMenu(true) : openMenu(key)));
    sel.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openMenu(key); }
    });
    menu.addEventListener('click', e => choose(e.target.closest('.lm')));
    menu.addEventListener('mousemove', e => {
      const li = e.target.closest('.lm');
      if (li && li.getAttribute('aria-disabled') !== 'true') activate([...menu.children].indexOf(li));
    });
    menu.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(menu.children[act]); }
      else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(false);
    });
  }
  document.addEventListener('pointerdown', e => {
    if (!openKey) return;
    const { sel, menu } = parts(openKey);
    if (!sel.contains(e.target) && !menu.contains(e.target)) closeMenu(false);
  });

  // ---- swap ----
  const icon = btn.querySelector('.swap-ic');
  const lbl = { del: legs.del.querySelector('.leg-label'), bom: legs.bom.querySelector('.leg-label') };
  const GAP = 887.99 - 217;                    // distance between the two card slots

  const W = S(0); tune(W, 170, 21);            // 0 = the first card departs, 1 = the second card departs
  const R = S(0); tune(R, 240, 22);            // icon turn, half a turn per swap
  let flips = 0, last = '';

  btn.addEventListener('click', () => {
    closeMenu(false);
    flips++;
    W.t = flips % 2;
    R.t = flips * 180;
    legs.del.style.zIndex = W.t ? 1 : 2;       // the card heading for the departure (left) slot passes in front
    legs.bom.style.zIndex = W.t ? 2 : 1;
  });

  function place(el, x, y, sc, op) {
    el.style.transform = Math.abs(x) < .01 && Math.abs(y) < .01 && Math.abs(sc - 1) < .0001 ? '' : `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
    el.style.opacity = op > .999 ? '' : op.toFixed(3);
  }
  function label(el, departs, k) {
    const text = departs ? 'DEPARTURE' : 'ARRIVAL';
    if (el.textContent !== text) el.textContent = text;
    el.style.opacity = k > .999 ? '' : k.toFixed(3);
  }

  Motion.register({
    frame(dt) {
      if (reduce) { W.x = W.t; R.x = R.t; return; }
      step(W, dt); step(R, dt);
    },
    render() {
      const key = W.x.toFixed(4) + '|' + R.x.toFixed(2);
      if (key === last) return;
      last = key;
      const s = W.x, p = clamp(s, 0, 1);
      const arc = Math.sin(Math.PI * p);       // 0 at rest, 1 mid-crossing
      const bomFront = W.t === 1;
      place(legs.del, s * GAP, bomFront ? 16 * arc : -10 * arc, bomFront ? 1 - .07 * arc : 1 + .02 * arc, bomFront ? 1 - .3 * arc : 1);
      place(legs.bom, -s * GAP, bomFront ? -10 * arc : 16 * arc, bomFront ? 1 + .02 * arc : 1 - .07 * arc, bomFront ? 1 : 1 - .3 * arc);

      // labels and the ticket line follow the cards across the middle
      const fade = clamp(Math.abs(p - .5) * 5, 0, 1);
      const flipped = p > .5;
      label(lbl.del, !flipped, fade);
      label(lbl.bom, flipped, fade);
      if (flipped !== bomDeparts) { bomDeparts = flipped; names(); routeLine(); }
      icon.style.transform = R.x ? `rotate(${R.x.toFixed(2)}deg)` : '';
    },
  });

  show('del', false); show('bom', false);
  window.Route = { TERMINALS, set: (key, code) => { pick[key] = code; show(key, true); }, state: () => ({ ...pick, bomDeparts }) };
})();

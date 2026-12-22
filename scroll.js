// Page helpers: zoom-aware geometry, smooth in-page scrolling that clears the
// sticky nav, the hero-nav -> dark-nav handover, the current section and the
// scroll speed (the hero plane uses it).
window.Page = (() => {
  const { S, tune, step, clamp, reduce } = Motion;
  const root = document.documentElement;
  const z = () => parseFloat(root.style.getPropertyValue('--z')) || 1;
  const pageY = () => scrollY / z();                       // scroll position in 1728-layout px
  const pageTop = el => (el.getBoundingClientRect().top + scrollY) / z();
  const CLEAR = 120;                                       // sticky nav is 20 + 68px; keep 32px of air under it

  // ---- where a link should land ----
  const ANCHOR = {
    'how-it-works': '.how-tag', 'benefits': '.ben-tag', 'where-it-works': '.stack',
    'plan-your-route': '.plan-eyebrow', 'faq': '.faq-card', 'pricing': '.pass',
  };
  function targetY(id) {
    if (id === 'top' || id === '') return 0;
    const sec = document.getElementById(id);
    if (!sec) return null;
    const el = (ANCHOR[id] && sec.querySelector(ANCHOR[id])) || sec;
    return Math.max(0, pageTop(el) - CLEAR);
  }
  const listeners = { go: [], section: [] };
  function go(id, opts = {}) {
    const y = targetY(id);
    if (y === null) return false;
    listeners.go.forEach(f => f(id));
    scrollTo({ top: Math.round(y * z()), behavior: reduce || opts.instant ? 'auto' : 'smooth' });
    if (history.replaceState) history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id);
    return true;
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (a.hasAttribute('data-placeholder')) { e.preventDefault(); return; }   // no destination in the design yet
    const id = a.getAttribute('href').slice(1);
    if (!a.hasAttribute('data-scroll') && id !== 'top') return;
    if (go(id)) { e.preventDefault(); if (a.closest('.nav-dark, .nav-hero')) a.blur(); }
  });

  // ---- nav morph + current section + scroll speed ----
  // One navigation in two states. At the top only the hero nav shows. Once the page scrolls past the
  // hero (while the hero nav is still docked at the top) one spring N turns it into the sticky nav, and
  // scrolling back up turns it back. The sticky nav's parts start exactly where the hero nav's are
  // (measured), so the handover frame is invisible: the hero nav hides on the same frame the sticky nav
  // appears, looking the same. Then, together but each on its own curve: the glass tab bar stretches
  // into the dark bar and darkens (the tab labels go from black to white), the logo glides into the
  // bar and settles to size, and the button slides in and slims. The two are never visible together.
  const hero = document.getElementById('hero');
  const navHero = document.getElementById('navHero');
  const navDark = document.getElementById('navDark');
  const N = S(0); tune(N, 80, 17.9);                       // critically damped: no bounce, ~0.7 s
  const SHOW_AT = 150, HIDE_AT = 210;                     // px before the hero's end (hysteresis)
  let first = true;
  const sections = [...document.querySelectorAll('[data-tab]')];
  let current, lastY = pageY(), lastT = performance.now(), speed = 0, ticking = false;

  function update() {
    ticking = false;
    const y = pageY();
    const heroH = hero.getBoundingClientRect().height / z();
    if (y > heroH - SHOW_AT) N.t = 1; else if (y < heroH - HIDE_AT) N.t = 0;
    if (first) { first = false; N.x = N.t; N.v = 0; }

    const probe = y + innerHeight / z() * .38;
    let id = null;
    for (const s of sections) {
      const top = pageTop(s), h = s.getBoundingClientRect().height / z();
      if (probe >= top && probe < top + h) { id = s.dataset.tab; break; }
    }
    if (id !== current) { current = id; listeners.section.forEach(f => f(id)); }
  }
  function onScroll() {
    const now = performance.now(), y = pageY();
    const v = Math.abs(y - lastY) / Math.max(1, now - lastT) * 1000;
    speed = Math.max(speed, v);
    lastY = y; lastT = now;
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measured = false; requestAnimationFrame(update); });
  Motion.register({ render(dt) { speed *= Math.pow(.08, dt); } });   // decays to ~8% in a second

  // where each part sits in the two states (1728-layout px, relative to the nav's top edge)
  const part = navDark && {
    bg: navDark.querySelector('.nav-bg'), logo: navDark.querySelector('.nav-logo'),
    tabs: navDark.querySelector('.tabs'), cta: navDark.querySelector('.btn-getapp'),
  };
  const END = { barX: 308, barW: 1110, logoX: 342, logoY: 15.5, ctaX: 1264, ctaY: 8, ctaH: 52, tabsY: 8 };
  let A = null, measured = false;
  function measure() {
    const zz = z(), top = navHero.getBoundingClientRect().top;
    const r = el => { const b = el.getBoundingClientRect(); return { x: b.left / zz, y: (b.top - top) / zz, w: b.width / zz, h: b.height / zz }; };
    const bar = r(navHero.querySelector('.nav-hero-tabs')), logo = r(navHero.querySelector('.nav-logo'));
    const tab0 = r(navHero.querySelector('.nav-hero-tabs a')), cta = r(navHero.querySelector('.btn-getapp'));
    const rowW = part.tabs.scrollWidth;
    A = {
      barX: bar.x, barW: bar.w, logoX: logo.x, logoY: logo.y, logoS: logo.w / 153,
      tabsX: tab0.x, tabsY: tab0.y, ctaX: cta.x, ctaY: cta.y, ctaH: cta.h,
      tabsX1: (END.logoX + 153 + END.ctaX) / 2 - rowW / 2,     // centred between the logo and the button
    };
    measured = true;
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measured = false; shown.clear(); });

  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const shown = new Map();
  const put = (el, prop, v) => { const k = el.className + prop; if (shown.get(k) !== v) { shown.set(k, v); el.style[prop] = v; } };
  const tr = (x, y, s) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)` + (s && Math.abs(s - 1) > .0005 ? ` scale(${s.toFixed(4)})` : '');
  let lastN = -1;
  function render(force) {
    const n = clamp(N.x, 0, 1);
    if (!force && Math.abs(n - lastN) < 1e-4 && measured) return;
    lastN = n;
    const dark = n > .002;
    put(navHero, 'visibility', dark ? 'hidden' : '');
    navHero.inert = dark;
    if (!navDark) return;
    put(navDark, 'visibility', dark ? 'visible' : '');
    navDark.inert = !dark || n < .5;
    if (!dark) return;
    if (!measured) measure();

    const c = sm(.15, .7, n);                              // colour: glass -> dark
    const l = sm(.05, 1, n), k = sm(0, .9, n);             // logo a touch later, button a touch sooner
    const v = Math.round(255 * (1 - c));
    put(part.bg, 'transform', tr(lerp(A.barX, END.barX, n), 0));
    put(part.bg, 'width', lerp(A.barW, END.barW, n).toFixed(2) + 'px');
    put(part.bg, 'backgroundColor', `rgba(${v},${v},${v},${lerp(.5, .8, c).toFixed(3)})`);
    put(part.bg, 'boxShadow', `0 18px 40px -24px rgba(15,23,42,${(.55 * c).toFixed(3)})`);
    put(part.tabs, 'transform', tr(lerp(A.tabsX, A.tabsX1, n), lerp(A.tabsY, END.tabsY, n)));
    const t = Math.round(255 * c);
    navDark.style.setProperty('--tc', `rgb(${t},${t},${t})`);
    navDark.classList.toggle('is-light', c < .5);
    navDark.classList.toggle('is-moving', n < .999);
    put(part.logo, 'transform', tr(lerp(A.logoX, END.logoX, l), lerp(A.logoY, END.logoY, l), lerp(A.logoS, 1, l)));
    put(part.cta, 'transform', tr(lerp(A.ctaX, END.ctaX, k), lerp(A.ctaY, END.ctaY, k)));
    put(part.cta, 'height', lerp(A.ctaH, END.ctaH, k).toFixed(2) + 'px');
  }
  Motion.register({
    frame(dt) { if (reduce) { N.x = N.t; N.v = 0; } else step(N, dt); },
    render() { render(false); },
  });
  update();

  // deep link on load (e.g. index.html#faq): land below the sticky nav
  if (location.hash.length > 1) {
    const id = decodeURIComponent(location.hash.slice(1));
    addEventListener('load', () => setTimeout(() => go(id, { instant: true }), 30));
  }

  return {
    z, pageY, pageTop, go,
    nav: n => { N.x = N.t = n; N.v = 0; render(true); },
    get speed() { return speed; },
    get section() { return current; },
    onGo: f => listeners.go.push(f),
    onSection: f => { listeners.section.push(f); f(current); },
  };
})();

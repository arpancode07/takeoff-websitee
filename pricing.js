// Pricing: "Buy the pass in the app" points the visitor at the QR code on the pass
// stub (the pass is bought in the app). The page scrolls the pass into view if it
// isn't, then the QR card pulses so it's clear where to scan.
(() => {
  const btn = document.getElementById('buyBtn');
  const qr = document.getElementById('qrCard');
  if (!btn || !qr) return;
  let t;
  btn.addEventListener('click', e => {
    e.preventDefault();
    const r = qr.getBoundingClientRect();
    if (r.top < 90 * Page.z() || r.bottom > innerHeight) Page.go('pricing');
    qr.classList.remove('focus'); void qr.offsetWidth; qr.classList.add('focus');
    clearTimeout(t); t = setTimeout(() => qr.classList.remove('focus'), 2100);
  });
})();

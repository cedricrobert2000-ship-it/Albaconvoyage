/* ==========================================================================
   AlbA Convoyages — Curseur « voiture » (test, nouvelle charte uniquement)
   Sur ordinateur : une petite voiture vue du dessus suit la souris, s'oriente
   dans le sens du déplacement et laisse une trace GPS en pointillés.
   Désactivé au tactile et si l'utilisateur réduit les animations.
   ========================================================================== */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.classList.contains('theme-clair') || document.querySelector('[data-game]')) return; // le mini-jeu a sa propre voiture
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const car = document.createElement('div');
  car.className = 'car-cursor';
  car.setAttribute('aria-hidden', 'true');
  car.innerHTML = `<svg viewBox="0 0 40 24" width="34" height="20">
    <rect x="1" y="2" width="38" height="20" rx="7" class="car-cursor__body"/>
    <path d="M25 5.5h5.5a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H25z" class="car-cursor__glass"/>
    <path d="M6 6h5v12H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" class="car-cursor__glass"/>
    <rect x="7" y="0" width="7" height="3" rx="1.5" class="car-cursor__wheel"/><rect x="26" y="0" width="7" height="3" rx="1.5" class="car-cursor__wheel"/>
    <rect x="7" y="21" width="7" height="3" rx="1.5" class="car-cursor__wheel"/><rect x="26" y="21" width="7" height="3" rx="1.5" class="car-cursor__wheel"/>
    <circle cx="37" cy="7" r="1.4" class="car-cursor__light"/><circle cx="37" cy="17" r="1.4" class="car-cursor__light"/>
  </svg>`;
  const TRAIL = 10;
  const dots = Array.from({ length: TRAIL }, (_, i) => {
    const d = document.createElement('span');
    d.className = 'car-trail';
    d.style.opacity = String(0.5 * (1 - i / TRAIL));
    document.body.appendChild(d);
    return d;
  });
  document.body.appendChild(car);
  root.classList.add('has-car-cursor');

  let x = -100, y = -100, tx = -100, ty = -100, angle = 0, shown = false, frame = 0;
  const history = [];
  addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!shown) { x = tx; y = ty; shown = true; car.classList.add('is-on'); }
    const t = e.target;
    car.classList.toggle('is-hover', !!t.closest?.('a, button, label, select, [role="tab"], summary'));
    car.classList.toggle('is-text', !!t.closest?.('input:not([type="radio"]):not([type="checkbox"]), textarea'));
  }, { passive: true });
  document.addEventListener('mouseleave', () => car.classList.remove('is-on'));
  document.addEventListener('mouseenter', () => { if (shown) car.classList.add('is-on'); });
  addEventListener('mousedown', () => car.classList.add('is-press'));
  addEventListener('mouseup', () => car.classList.remove('is-press'));

  const tick = () => {
    const dx = tx - x, dy = ty - y;
    x += dx * 0.22; y += dy * 0.22;
    // Orientation : seulement quand la voiture roule vraiment
    if (Math.hypot(dx, dy) > 2) {
      const target = Math.atan2(dy, dx) * 180 / Math.PI;
      let diff = ((target - angle + 540) % 360) - 180;
      angle += diff * 0.18;
    }
    car.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg)`;
    // Trace GPS : points espacés le long du trajet
    const last = history[0];
    if (!last || Math.hypot(last[0] - x, last[1] - y) > 9) { history.unshift([x, y]); history.length = Math.min(history.length, TRAIL); }
    else if (history.length > 1 && frame++ % 4 === 0) history.pop(); // à l'arrêt, la trace s'efface
    dots.forEach((d, i) => {
      const p = history[i + 1];
      d.style.transform = p ? `translate3d(${p[0]}px, ${p[1]}px, 0)` : 'translate3d(-100px,-100px,0)';
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

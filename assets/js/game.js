/* ==========================================================================
   AlbA Convoyages — Mini-jeu « Mission convoyage » (jeu.html, pour le fun)
   Route vue du dessus, 3 voies. La voiture (même dessin que le curseur) suit
   le doigt, la souris ou les flèches. Esquiver les obstacles, passer les péages
   par la voie verte, rallier Lyon. 3 vies.
   ========================================================================== */
(() => {
  'use strict';
  const root = document.querySelector('[data-game]');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const $ = (s) => root.querySelector(s);
  const screens = [...root.querySelectorAll('[data-screen]')];
  const css = getComputedStyle(document.documentElement);
  const C = {
    car: css.getPropertyValue('--electric-500').trim() || '#1f8fe0',
    navy: css.getPropertyValue('--navy-900').trim() || '#14233b',
    lime: css.getPropertyValue('--lime-500').trim() || '#a5c420',
    road: '#d6e1ed', line: '#ffffff', edge: '#b9c8d8',
  };
  const TOTAL_KM = 465, DURATION = 55; // secondes de jeu pour le trajet complet
  const TOLLS = [17, 36];               // passages au péage (en secondes)
  // Jour / nuit : 0 = plein jour, 1 = nuit (crépuscule, nuit, aube, puis le soir à l'arrivée)
  const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const nightAt = (s) => Math.max(smooth(13, 18, s) * (1 - smooth(29, 34, s)), smooth(43, 49, s));
  const veil = document.createElement('div');
  veil.className = 'game__veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  const shade = document.createElement('canvas'); // calque de nuit (avec la découpe des phares)
  const sctx = shade.getContext('2d');
  let night = 0;

  let W = 0, H = 0, dpr = 1, road = { x: 0, w: 0, lane: 0 };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = shade.width = Math.round(W * dpr); canvas.height = shade.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    road.w = Math.min(460, W - 24); road.x = (W - road.w) / 2; road.lane = road.w / 3;
  };
  const laneX = (i) => road.x + road.lane * (i + 0.5);

  // ---------- Dessins ----------
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  // Voiture du curseur (viewBox 40×24, orientée vers la droite) dessinée vers le haut ou le bas
  const drawCar = (x, y, color, dir = -1, scale = 1.45) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir * Math.PI / 2); ctx.scale(scale, scale); ctx.translate(-20, -12);
    ctx.shadowColor = 'rgba(20,35,59,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = C.navy;
    [[7, 0], [26, 0], [7, 21], [26, 21]].forEach(([wx, wy]) => { rr(wx, wy, 7, 3, 1.5); ctx.fill(); });
    ctx.fillStyle = color; rr(1, 2, 38, 20, 7); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    rr(25, 5.5, 8.5, 13, 3); ctx.fill(); rr(4, 6, 7, 12, 2); ctx.fill();
    ctx.fillStyle = '#fff7c2'; [7, 17].forEach((ly) => { ctx.beginPath(); ctx.arc(37, ly, 1.4, 0, 7); ctx.fill(); });
    ctx.restore();
  };
  const DRAW = {
    cone: (o) => {
      ctx.fillStyle = '#e8590c'; ctx.beginPath(); ctx.moveTo(o.x, o.y - 16); ctx.lineTo(o.x + 12, o.y + 12); ctx.lineTo(o.x - 12, o.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(o.x - 6, o.y - 2, 12, 4);
      ctx.fillStyle = C.navy; rr(o.x - 15, o.y + 11, 30, 5, 2); ctx.fill();
    },
    hole: (o) => {
      ctx.fillStyle = '#6b7a8f'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 24, 14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3d4756'; ctx.beginPath(); ctx.ellipse(o.x + 2, o.y + 2, 16, 9, 0, 0, 7); ctx.fill();
    },
    car: (o) => { drawCar(o.x, o.y, o.color, 1, 1.4); tail(o.x, o.y - 26, 9); },
    truck: (o) => {
      ctx.save(); ctx.shadowColor = 'rgba(20,35,59,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#eef2f7'; rr(o.x - 22, o.y - 52, 44, 76, 5); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = C.edge; ctx.lineWidth = 2; rr(o.x - 22, o.y - 52, 44, 76, 5); ctx.stroke();
      ctx.fillStyle = C.navy; rr(o.x - 20, o.y + 26, 40, 26, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(o.x - 15, o.y + 40, 30, 8, 2); ctx.fill();
      ctx.restore(); tail(o.x, o.y - 52, 16);
    },
    toll: (o) => {
      ctx.fillStyle = 'rgba(20,35,59,.92)'; rr(road.x - 8, o.y - 30, road.w + 16, 14, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 10px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PÉAGE', W / 2, o.y - 20);
      for (let i = 0; i < 3; i++) {
        const x0 = road.x + road.lane * i;
        if (i === o.open) {
          ctx.fillStyle = 'rgba(165,196,32,.45)'; ctx.fillRect(x0 + 4, o.y - 12, road.lane - 8, 26);
          ctx.save(); ctx.fillStyle = C.lime; ctx.shadowColor = C.lime; ctx.shadowBlur = 14;
          const cx = x0 + road.lane / 2; // flèche verte : voie ouverte
          ctx.beginPath(); ctx.moveTo(cx, o.y - 10); ctx.lineTo(cx + 10, o.y + 2); ctx.lineTo(cx + 4, o.y + 2); ctx.lineTo(cx + 4, o.y + 12); ctx.lineTo(cx - 4, o.y + 12); ctx.lineTo(cx - 4, o.y + 2); ctx.lineTo(cx - 10, o.y + 2); ctx.closePath(); ctx.fill();
          ctx.restore();
        } else {
          for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#d92d20'; ctx.fillRect(x0 + 6 + k * (road.lane - 12) / 6, o.y - 6, (road.lane - 12) / 6, 10); }
        }
        ctx.fillStyle = C.navy; ctx.fillRect(x0 - 3, o.y - 16, 6, 28);
      }
      ctx.fillStyle = C.navy; ctx.fillRect(road.x + road.w - 3, o.y - 16, 6, 28);
    },
  };
  // Feux arrière rouges, visibles quand il fait sombre
  function tail(x, y, gap) {
    if (night < 0.15) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, night * 1.4); ctx.fillStyle = '#ff3b30'; ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 12;
    [-gap, gap].forEach((dx) => { ctx.beginPath(); ctx.arc(x + dx, y, 2.6, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  const SIZE = { cone: [26, 30], hole: [44, 26], car: [32, 54], truck: [44, 104] };
  const CAR_COLORS = ['#8a96a8', '#ffffff', '#3d4756', '#c9dcef'];

  // ---------- État ----------
  let state = 'start', t = 0, speed = 0, scroll = 0, lives = 3, hitUntil = 0, dodged = 0, hits = 0;
  let objs = [], nextSpawn = 0, tollsLeft = [], last = 0, raf = 0;
  const player = { x: 0, tx: 0, y: 0 };
  const keys = { left: false, right: false };

  const show = (name) => screens.forEach((s) => { s.hidden = s.dataset.screen !== name; });
  const hud = () => {
    const done = Math.min(1, t / DURATION);
    $('.game__fill').style.width = `${done * 100}%`;
    $('.game__car-dot').style.left = `${done * 100}%`;
    $('[data-km]').textContent = Math.max(0, Math.round(TOTAL_KM * (1 - done)));
    const l = $('[data-lives]'); const n = Math.max(0, Math.min(3, lives)); l.innerHTML = '<i></i>'.repeat(n) + '<i class="is-lost"></i>'.repeat(3 - n);
    l.setAttribute('aria-label', `${lives} vie${lives > 1 ? 's' : ''}`);
  };

  const start = () => {
    resize();
    night = 0; veil.style.opacity = 0; document.body.classList.remove('is-night');
    state = 'play'; t = 0; speed = 300; scroll = 0; lives = location.hash === '#invincible' ? 99 : 3; // #invincible : pour tester la fin hitUntil = 0; dodged = 0; hits = 0;
    objs = []; nextSpawn = 1.2; tollsLeft = [...TOLLS];
    player.x = player.tx = laneX(1); player.y = H - 70;
    show(''); hud(); root.classList.add('is-playing');
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  };
  const end = (won) => {
    state = won ? 'won' : 'lost';
    root.classList.remove('is-playing');
    if (won) {
      $('[data-time]').textContent = Math.round(t);
      $('[data-dodged]').textContent = dodged;
      $('[data-state]').textContent = hits === 0 ? 'parfait, zéro rayure' : hits === 1 ? 'une petite rayure' : 'quelques rayures';
    } else $('[data-left]').textContent = Math.max(0, Math.round(TOTAL_KM * (1 - t / DURATION)));
    show(state);
    (window.dataLayer = window.dataLayer || []).push({ event: 'mini_jeu', resultat: state, secondes: Math.round(t) });
  };

  // ---------- Apparition des obstacles ----------
  const spawn = () => {
    const types = ['cone', 'hole', 'car', 'car', 'truck'];
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const count = t > 20 && Math.random() < 0.35 ? 2 : 1; // jamais les 3 voies bloquées
    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const [w, h] = SIZE[type];
      objs.push({ type, x: laneX(lanes[i]), y: -h, w, h, rel: type === 'car' || type === 'truck' ? 0.55 : 1, color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)] });
    }
  };

  const hit = () => {
    if (t < hitUntil) return;
    lives--; hits++; hitUntil = t + 1.4;
    if (navigator.vibrate) navigator.vibrate(120);
    root.classList.remove('is-shake'); void root.offsetWidth; root.classList.add('is-shake');
    if (lives <= 0) end(false);
  };

  // ---------- Boucle ----------
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (state === 'play') update(dt);
    draw();
    if (state === 'play') raf = requestAnimationFrame(loop);
  };
  const update = (dt) => {
    t += dt;
    night = nightAt(t);
    veil.style.opacity = (night * 0.82).toFixed(3);
    document.body.classList.toggle('is-night', night > 0.45);
    speed = 300 + Math.min(1, t / DURATION) * 240;
    scroll = (scroll + speed * dt) % 60;
    // Pilotage
    if (keys.left) player.tx -= 420 * dt;
    if (keys.right) player.tx += 420 * dt;
    const min = road.x + 22, max = road.x + road.w - 22;
    player.tx = Math.max(min, Math.min(max, player.tx));
    player.x += (player.tx - player.x) * Math.min(1, dt * 12);
    // Péages
    if (tollsLeft.length && t >= tollsLeft[0]) { tollsLeft.shift(); objs.push({ type: 'toll', y: -40, rel: 1, open: Math.floor(Math.random() * 3) }); nextSpawn = t + 1.6; }
    const nearToll = tollsLeft.length && tollsLeft[0] - t < 1.4;
    if (t >= nextSpawn && !nearToll && t < DURATION - 2) { spawn(); nextSpawn = t + Math.max(0.55, 1.15 - t / 80) + Math.random() * 0.4; }
    // Déplacements et collisions (boîtes un peu réduites pour rester indulgent)
    const pw = 30, ph = 50;
    objs.forEach((o) => {
      o.y += speed * o.rel * dt;
      if (o.type === 'toll') {
        if (!o.checked && o.y > player.y - 4) {
          o.checked = true;
          const lane = Math.floor((player.x - road.x) / road.lane);
          if (lane !== o.open) hit(); else dodged++;
        }
        return;
      }
      if (!o.done && Math.abs(o.x - player.x) < (o.w + pw) / 2 - 6 && Math.abs(o.y - player.y) < (o.h + ph) / 2 - 8) { o.done = true; hit(); }
      if (!o.done && o.y - o.h / 2 > player.y + ph / 2) { o.done = true; dodged++; }
    });
    objs = objs.filter((o) => o.y < H + 140);
    if (state === 'play' && t >= DURATION) end(true);
    hud();
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    // Route
    ctx.fillStyle = C.road; rr(road.x, -10, road.w, H + 20, 0); ctx.fill();
    ctx.fillStyle = C.edge; ctx.fillRect(road.x, 0, 4, H); ctx.fillRect(road.x + road.w - 4, 0, 4, H);
    ctx.fillStyle = C.line;
    for (let i = 1; i < 3; i++) for (let y = -60 + scroll; y < H; y += 60) ctx.fillRect(road.x + road.lane * i - 2, y, 4, 30);
    objs.forEach((o) => { if (o.type !== 'toll') DRAW[o.type](o); });
    // Nuit : la route s'assombrit, les phares éclairent devant la voiture
    if (night > 0.01) {
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, W, H);
      sctx.fillStyle = `rgba(6, 14, 30, ${0.62 * night})`;
      sctx.fillRect(road.x - 2, 0, road.w + 4, H);
      sctx.globalCompositeOperation = 'destination-out';
      const g = sctx.createRadialGradient(player.x, player.y - 40, 10, player.x, player.y - 130, 190);
      g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = g;
      sctx.beginPath(); sctx.moveTo(player.x - 12, player.y - 30); sctx.lineTo(player.x - 95, player.y - 300); sctx.lineTo(player.x + 95, player.y - 300); sctx.lineTo(player.x + 12, player.y - 30); sctx.closePath(); sctx.fill();
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(shade, 0, 0); ctx.restore();
      // Halo des phares
      ctx.save(); ctx.globalAlpha = night * 0.35;
      const h = ctx.createLinearGradient(0, player.y - 30, 0, player.y - 260);
      h.addColorStop(0, 'rgba(255,247,194,.9)'); h.addColorStop(1, 'rgba(255,247,194,0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.moveTo(player.x - 12, player.y - 30); ctx.lineTo(player.x - 80, player.y - 260); ctx.lineTo(player.x + 80, player.y - 260); ctx.lineTo(player.x + 12, player.y - 30); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Péages éclairés : toujours bien visibles, même de nuit
    objs.forEach((o) => { if (o.type === 'toll') DRAW.toll(o); });
    // Voiture du joueur (clignote après un choc)
    if (!(t < hitUntil && Math.floor(t * 10) % 2)) drawCar(player.x, player.y, C.car);
  };

  // ---------- Commandes ----------
  const pointer = (e) => { if (state !== 'play') return; const r = canvas.getBoundingClientRect(); player.tx = e.clientX - r.left; };
  canvas.addEventListener('pointerdown', (e) => { pointer(e); canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) pointer(e); });
  addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'a', 'q'].includes(e.key)) { keys.left = true; e.preventDefault(); }
    if (['ArrowRight', 'd'].includes(e.key)) { keys.right = true; e.preventDefault(); }
    if ((e.key === 'Enter' || e.key === ' ') && state !== 'play' && !e.target.closest('a, button')) { e.preventDefault(); start(); }
  });
  addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'a', 'q'].includes(e.key)) keys.left = false;
    if (['ArrowRight', 'd'].includes(e.key)) keys.right = false;
  });
  root.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', start));
  addEventListener('resize', () => { const k = road.w ? (player.x - road.x) / road.w : 0.5; resize(); player.x = player.tx = road.x + k * road.w; player.y = H - 70; draw(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') { state = 'pause'; } else if (!document.hidden && state === 'pause') { state = 'play'; last = performance.now(); raf = requestAnimationFrame(loop); } });

  resize(); player.x = player.tx = laneX(1); player.y = H - 70; hud(); draw();
})();

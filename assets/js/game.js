/* ==========================================================================
   AlbA Convoyages — Mini-jeu « Mission convoyage » (jeu.html, pour le fun)
   Route vue du dessus, 3 voies. La voiture (même dessin que le curseur) suit
   le doigt, la souris ou les flèches. Ramasser les 6 colis et arriver à Lyon
   avec TOUS les colis. Un choc fait perdre un colis (il réapparaît plus loin)
   et abîme la voiture (3 chocs = fin). Cycle jour / nuit, ou version de nuit.
   Ajoutez #invincible à l'URL pour tester la fin sans perdre.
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
    road: '#3b4049', line: '#f4c430', edge: '#f2f4f7', rail: '#f4c430', grass: '#8cc79a', amber: '#ffb020', red: '#ff3b30',
  };
  const TOTAL_KM = 465, DURATION = 60, PARCELS = 6;
  const TOLLS = [18, 41];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- Jour / nuit ----------
  const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  let nightMode = false;
  const nightAt = (s) => (nightMode ? 1 : Math.max(smooth(11, 15, s) * (1 - smooth(30, 34, s)), smooth(45, 49, s)));
  const veil = document.createElement('div');
  veil.className = 'game__veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  const shade = document.createElement('canvas'); // calque d'obscurité, découpé par les phares et lampadaires
  const sctx = shade.getContext('2d');
  let night = 0;

  // ---------- Textures low-poly (calculées une fois) ----------
  const makeTile = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); return c; };
  const grassTile = makeTile(96, (g, n) => {
    const greens = ['#86c294', '#8fca9c', '#7fb98d', '#97d0a3', '#8ac597', '#7bb489'];
    const step = n / 3;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      const x0 = x * step, y0 = y * step;
      g.fillStyle = greens[(x + y * 2) % greens.length]; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + step, y0); g.lineTo(x0, y0 + step); g.closePath(); g.fill();
      g.fillStyle = greens[(x * 3 + y + 1) % greens.length]; g.beginPath(); g.moveTo(x0 + step, y0); g.lineTo(x0 + step, y0 + step); g.lineTo(x0, y0 + step); g.closePath(); g.fill();
    }
  });
  const asphaltTile = makeTile(64, (g, n) => {
    g.fillStyle = C.road; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(10, 8); g.lineTo(18, 20); g.lineTo(15, 30); g.moveTo(44, 40); g.lineTo(52, 47); g.stroke();
  });
  let grassPat = null, asphaltPat = null;

  // ---------- Dimensions ----------
  let W = 0, H = 0, dpr = 1;
  const road = { x: 0, w: 0, lane: 0 };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = shade.width = Math.round(W * dpr); canvas.height = shade.height = Math.round(H * dpr);
    road.w = Math.min(420, W - 72); road.x = (W - road.w) / 2; road.lane = road.w / 3;
  };
  const laneX = (i) => road.x + road.lane * (i + 0.5);

  // ---------- Dessins ----------
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const glow = (x, y, r, color, a = 1) => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = r * 4; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); };
  // Voiture du curseur (viewBox 40×24, orientée vers la droite), tournée vers le haut (-1) ou le bas (1)
  const drawCar = (x, y, color, dir = -1, scale = 1.4) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir * Math.PI / 2); ctx.scale(scale, scale); ctx.translate(-20, -12);
    ctx.shadowColor = 'rgba(20,35,59,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = C.navy;
    [[7, 0], [26, 0], [7, 21], [26, 21]].forEach(([wx, wy]) => { rr(ctx, wx, wy, 7, 3, 1.5); ctx.fill(); });
    ctx.fillStyle = color; rr(ctx, 1, 2, 38, 20, 7); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    rr(ctx, 25, 5.5, 8.5, 13, 3); ctx.fill(); rr(ctx, 4, 6, 7, 12, 2); ctx.fill();
    ctx.fillStyle = '#fff7c2'; [7, 17].forEach((ly) => { ctx.beginPath(); ctx.arc(37, ly, 1.4, 0, 7); ctx.fill(); });
    ctx.restore();
  };
  const parcelBox = (x, y, s = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#c98a4b'; rr(ctx, -14, -12, 28, 24, 4); ctx.fill();
    ctx.fillStyle = '#e7b37a'; ctx.fillRect(-14, -12, 28, 7);
    ctx.fillStyle = '#f6e3b4'; ctx.fillRect(-3, -12, 6, 24);
    ctx.fillStyle = C.car; ctx.font = '700 7px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('AlbA', 0, 8);
    ctx.restore();
  };

  const DRAW = {
    cone: (o) => {
      ctx.fillStyle = '#e8590c'; ctx.beginPath(); ctx.moveTo(o.x, o.y - 16); ctx.lineTo(o.x + 12, o.y + 12); ctx.lineTo(o.x - 12, o.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(o.x - 6, o.y - 2, 12, 4);
      ctx.fillStyle = C.navy; rr(ctx, o.x - 15, o.y + 11, 30, 5, 2); ctx.fill();
    },
    hole: (o) => {
      ctx.fillStyle = '#6b7a8f'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 24, 14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3d4756'; ctx.beginPath(); ctx.ellipse(o.x + 2, o.y + 2, 16, 9, 0, 0, 7); ctx.fill();
    },
    oil: (o) => {
      const g = ctx.createRadialGradient(o.x - 6, o.y - 4, 2, o.x, o.y, 30);
      g.addColorStop(0, '#5b4b8a'); g.addColorStop(0.45, '#1f3b4d'); g.addColorStop(1, '#151b26');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(o.x, o.y, 30, 18, 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(160,220,255,.35)'; ctx.beginPath(); ctx.ellipse(o.x - 8, o.y - 5, 9, 3, 0.3, 0, 7); ctx.fill();
    },
    car: (o) => drawCar(o.x, o.y, o.color, 1, 1.35),
    truck: (o) => {
      ctx.save(); ctx.shadowColor = 'rgba(20,35,59,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#eef2f7'; rr(ctx, o.x - 22, o.y - 52, 44, 76, 5); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = C.car; ctx.font = '700 11px "DM Sans", sans-serif'; ctx.textAlign = 'center';
      ctx.save(); ctx.translate(o.x, o.y - 14); ctx.rotate(Math.PI / 2); ctx.fillText('TRANSPORT', 0, 4); ctx.restore();
      ctx.fillStyle = C.navy; rr(ctx, o.x - 20, o.y + 26, 40, 26, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(ctx, o.x - 15, o.y + 40, 30, 8, 2); ctx.fill();
      ctx.restore();
    },
    tractor: (o) => {
      ctx.fillStyle = '#1b1f27'; rr(ctx, o.x - 24, o.y - 20, 12, 24, 3); ctx.fill(); rr(ctx, o.x + 12, o.y - 20, 12, 24, 3); ctx.fill();
      rr(ctx, o.x - 20, o.y + 14, 8, 12, 2); ctx.fill(); rr(ctx, o.x + 12, o.y + 14, 8, 12, 2); ctx.fill();
      ctx.fillStyle = '#3f9b3a'; rr(ctx, o.x - 13, o.y - 22, 26, 50, 6); ctx.fill();
      ctx.fillStyle = '#d8f0d2'; rr(ctx, o.x - 10, o.y - 18, 20, 16, 3); ctx.fill();
      o.beacon = Math.floor(t * 4) % 2 === 0;
      ctx.fillStyle = o.beacon ? C.amber : '#b5761a'; ctx.beginPath(); ctx.arc(o.x, o.y - 10, 4, 0, 7); ctx.fill();
    },
    works: (o) => {
      for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#e8590c'; ctx.fillRect(o.x - o.w / 2 + k * o.w / 5, o.y - 7, o.w / 5, 14); }
      ctx.fillStyle = C.navy; ctx.fillRect(o.x - o.w / 2 - 2, o.y - 9, 4, 18); ctx.fillRect(o.x + o.w / 2 - 2, o.y - 9, 4, 18);
      ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.moveTo(o.x, o.y - 30); ctx.lineTo(o.x + 13, o.y - 10); ctx.lineTo(o.x - 13, o.y - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C.navy; ctx.font = '700 11px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', o.x, o.y - 13);
    },
    deer: (o) => {
      ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.vx > 0 ? 1 : -1, 1);
      ctx.fillStyle = '#9a6a3f'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(20, -2, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(22, -7); ctx.lineTo(26, -15); ctx.moveTo(18, -7); ctx.lineTo(14, -15); ctx.moveTo(25, -12); ctx.lineTo(29, -12); ctx.stroke();
      ctx.fillStyle = '#f3e3cf'; ctx.beginPath(); ctx.arc(-17, 0, 3, 0, 7); ctx.fill();
      ctx.restore();
    },
    ducks: (o) => {
      for (let k = 0; k < 4; k++) {
        const dx = o.x - Math.sign(o.vx) * k * 16, s = k ? 0.7 : 1;
        ctx.fillStyle = k ? '#ffe066' : '#f5f0e6'; ctx.beginPath(); ctx.ellipse(dx, o.y, 8 * s, 6 * s, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f08c00'; ctx.beginPath(); ctx.arc(dx + Math.sign(o.vx) * 8 * s, o.y, 2.2 * s, 0, 7); ctx.fill();
      }
    },
    parcel: (o) => { ctx.save(); ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 6); ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(o.x, o.y, 24, 0, 7); ctx.fill(); ctx.restore(); parcelBox(o.x, o.y + Math.sin(t * 5) * 2, 1.05); },
    coffee: (o) => {
      ctx.fillStyle = '#fff'; rr(ctx, o.x - 10, o.y - 10, 20, 20, 5); ctx.fill();
      ctx.fillStyle = '#6f4e37'; ctx.beginPath(); ctx.arc(o.x, o.y, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x + 11, o.y, 4, -1.4, 1.4); ctx.stroke();
    },
    toll: (o) => {
      ctx.fillStyle = 'rgba(20,35,59,.95)'; rr(ctx, road.x - 8, o.y - 30, road.w + 16, 14, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 10px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PÉAGE', W / 2, o.y - 20);
      for (let i = 0; i < 3; i++) {
        const x0 = road.x + road.lane * i;
        if (i === o.open) {
          ctx.fillStyle = 'rgba(165,196,32,.45)'; ctx.fillRect(x0 + 4, o.y - 12, road.lane - 8, 26);
          ctx.save(); ctx.fillStyle = C.lime; ctx.shadowColor = C.lime; ctx.shadowBlur = 14;
          const cx = x0 + road.lane / 2;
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
  // Lumières qui restent visibles dans le noir (dessinées par-dessus l'obscurité)
  const LIGHTS = {
    car: (o) => { glow(o.x - 9, o.y - 26, 2.6, C.red, night); glow(o.x + 9, o.y - 26, 2.6, C.red, night); },
    truck: (o) => { glow(o.x - 16, o.y - 52, 3, C.red, night); glow(o.x + 16, o.y - 52, 3, C.red, night); },
    tractor: (o) => { if (o.beacon) glow(o.x, o.y - 10, 4, C.amber, night); glow(o.x - 8, o.y - 22, 2, C.red, night * 0.8); glow(o.x + 8, o.y - 22, 2, C.red, night * 0.8); },
    works: (o) => { if (Math.floor(t * 3) % 2) { glow(o.x - o.w / 2, o.y - 12, 3.5, C.amber, night); glow(o.x + o.w / 2, o.y - 12, 3.5, C.amber, night); } },
    cone: (o) => { ctx.save(); ctx.globalAlpha = night * 0.7; ctx.fillStyle = '#fff'; ctx.fillRect(o.x - 6, o.y - 2, 12, 4); ctx.restore(); },
    deer: (o) => { const d = o.vx > 0 ? 1 : -1; glow(o.x + d * 22, o.y - 4, 1.8, '#c6ff7a', night); glow(o.x + d * 22, o.y + 1, 1.8, '#c6ff7a', night); },
    parcel: (o) => { ctx.save(); ctx.globalAlpha = night * (0.5 + 0.3 * Math.sin(t * 6)); ctx.fillStyle = C.lime; ctx.shadowColor = C.lime; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(o.x, o.y, 16, 0, 7); ctx.fill(); ctx.restore(); parcelBox(o.x, o.y, 1); },
    coffee: (o) => glow(o.x, o.y, 6, '#ffd8a8', night * 0.8),
  };
  const SIZE = { cone: [26, 30], hole: [44, 26], oil: [56, 32], car: [32, 54], truck: [44, 104], tractor: [46, 52], works: [0, 18], deer: [44, 20], ducks: [64, 14], parcel: [30, 26], coffee: [24, 24] };
  const CAR_COLORS = ['#e03131', '#f5c518', '#ffffff', '#8a96a8', '#e8590c', '#2f9e44'];

  // ---------- État ----------
  let dist = 0, state = 'start', t = 0, speed = 0, scroll = 0, lives = 3, hitUntil = 0, slideUntil = 0, dodged = 0, hits = 0;
  let carried = 0, pending = PARCELS, objs = [], decor = [], texts = [], nextSpawn = 0, nextParcel = 0, nextDecor = 0, tollsLeft = [], last = 0, raf = 0;
  const player = { x: 0, tx: 0, y: 0 };
  const keys = { left: false, right: false };

  const show = (name) => screens.forEach((s) => { s.hidden = s.dataset.screen !== name; });
  const hud = () => {
    const done = Math.min(1, t / DURATION);
    $('.game__fill').style.width = `${done * 100}%`;
    $('.game__car-dot').style.left = `${done * 100}%`;
    $('[data-km]').textContent = Math.max(0, Math.round(TOTAL_KM * (1 - done)));
    $('[data-speed]').textContent = state === 'play' ? Math.round(speed / 2.9) : 0;
    const n = Math.max(0, Math.min(3, lives)), l = $('[data-lives]');
    l.innerHTML = '<i></i>'.repeat(n) + '<i class="is-lost"></i>'.repeat(3 - n);
    l.setAttribute('aria-label', `${n} vie${n > 1 ? 's' : ''}`);
    const p = $('[data-parcels]');
    p.innerHTML = '<i class="is-on"></i>'.repeat(carried) + '<i></i>'.repeat(PARCELS - carried);
    p.setAttribute('aria-label', `${carried} colis sur ${PARCELS}`);
  };
  const say = (text, x, y, color = C.navy) => texts.push({ text, x, y, color, life: 1 });

  const start = (night = false) => {
    resize();
    nightMode = night;
    dist = 0; state = 'play'; t = 0; speed = 290; scroll = 0; hitUntil = 0; slideUntil = 0; dodged = 0; hits = 0;
    lives = location.hash === '#invincible' ? 99 : 3;
    carried = 0; pending = PARCELS; objs = []; texts = []; decor = []; nextSpawn = 1.4; nextParcel = 2.2; nextDecor = 0; tollsLeft = [...TOLLS];
    for (let y = -40; y < H + 40; y += 70) addDecor(y);
    player.x = player.tx = laneX(1); player.y = H - 70;
    show(''); hud(); root.classList.add('is-playing');
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  };
  const end = (won, reason) => {
    state = won ? 'won' : 'lost';
    root.classList.remove('is-playing');
    if (won) {
      $('[data-time]').textContent = Math.round(t);
      $('[data-dodged]').textContent = dodged;
      $('[data-state]').textContent = hits === 0 ? 'parfait, zéro rayure' : hits === 1 ? 'une petite rayure' : 'quelques rayures';
    } else if (reason === 'parcels') {
      $('[data-lost-title]').textContent = 'Livraison incomplète';
      $('[data-lost-text]').innerHTML = `Arrivé à Lyon avec <b>${carried} colis sur ${PARCELS}</b>. Pour gagner, il faut tous les livrer.`;
    } else {
      $('[data-lost-title]').textContent = 'Le véhicule a besoin du garage';
      $('[data-lost-text]').innerHTML = `Trop de chocs, à <b>${Math.max(0, Math.round(TOTAL_KM * (1 - t / DURATION)))} km</b> de Lyon. Nos convoyeurs, eux, livrent sans une rayure.`;
    }
    show(state);
    (window.dataLayer = window.dataLayer || []).push({ event: 'mini_jeu', resultat: state, colis: carried, nuit: nightMode, secondes: Math.round(t) });
  };

  // ---------- Décor et obstacles ----------
  function addDecor(y) {
    const sides = [[0, road.x - 14], [road.x + road.w + 14, W]];
    sides.forEach(([a, b], side) => {
      if (b - a < 14) return;
      const edge = side ? a : b;
      const r = Math.random();
      if (r < 0.22) decor.push({ type: 'lamp', side, x: edge + (side ? 2 : -2), y });
      else if (r < 0.32) decor.push({ type: 'sign', side, x: side ? a + 14 : b - 14, y });
      else if (r < 0.4 && b - a > 110) decor.push({ type: 'house', x: rand(a + 40, b - 40), y, roof: pick(['#b5523b', '#9c4430', '#c0634a']) });
      // sapins et rochers, plus nombreux sur grand écran
      const n = Math.min(5, Math.floor((b - a) / 55) + 1);
      for (let k = 0; k < n; k++) decor.push({ type: Math.random() < 0.75 ? 'tree' : 'rock', x: rand(a + 8, b - 8), y: y + rand(-30, 30), r: rand(11, 19) });
    });
    decor.sort((p, q) => p.y - q.y);
  }
  // Ombres portées vers le bas à gauche, comme un soleil en haut à droite
  const shadowPoly = (pts) => { ctx.fillStyle = 'rgba(30,60,45,.28)'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const drawDecor = (d) => {
    if (d.type === 'tree') {
      const r = d.r;
      shadowPoly([[d.x - r * 0.7, d.y + r * 0.3], [d.x + r * 0.7, d.y + r * 0.3], [d.x - r * 1.6, d.y + r * 2.6]]);
      [[1, '#4f9a45', '#63b357'], [0.72, '#5aa84f', '#73c266'], [0.45, '#68b75b', '#86d176']].forEach(([k, dark, light]) => {
        const rr2 = r * k;
        ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(d.x, d.y - rr2); ctx.lineTo(d.x + rr2, d.y + rr2 * 0.6); ctx.lineTo(d.x, d.y + rr2 * 0.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(d.x, d.y - rr2); ctx.lineTo(d.x, d.y + rr2 * 0.6); ctx.lineTo(d.x - rr2, d.y + rr2 * 0.6); ctx.closePath(); ctx.fill();
      });
    } else if (d.type === 'rock') {
      const r = d.r * 0.55;
      shadowPoly([[d.x - r, d.y], [d.x + r * 0.6, d.y + r * 0.4], [d.x - r * 0.8, d.y + r * 1.6]]);
      ctx.fillStyle = '#5c6470'; ctx.beginPath(); ctx.moveTo(d.x - r, d.y); ctx.lineTo(d.x - r * 0.3, d.y - r * 0.8); ctx.lineTo(d.x + r * 0.8, d.y - r * 0.3); ctx.lineTo(d.x + r * 0.6, d.y + r * 0.5); ctx.lineTo(d.x - r * 0.4, d.y + r * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a838f'; ctx.beginPath(); ctx.moveTo(d.x - r * 0.3, d.y - r * 0.8); ctx.lineTo(d.x + r * 0.8, d.y - r * 0.3); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
    } else if (d.type === 'house') {
      shadowPoly([[d.x - 30, d.y + 20], [d.x + 30, d.y + 20], [d.x + 10, d.y + 38], [d.x - 50, d.y + 38]]);
      ctx.fillStyle = d.roof; ctx.fillRect(d.x - 30, d.y - 20, 30, 40);
      ctx.fillStyle = '#8a3a29'; ctx.fillRect(d.x, d.y - 20, 30, 40);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(d.x - 1, d.y - 20, 2, 40);
      ctx.fillStyle = '#d9d2c5'; ctx.fillRect(d.x + 12, d.y - 14, 7, 7);
    } else if (d.type === 'lamp') {
      ctx.fillStyle = '#5c6470'; ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, 7); ctx.fill(); ctx.fillRect(d.side ? d.x - 24 : d.x, d.y - 1.5, 24, 3);
      ctx.fillStyle = '#e9edf2'; ctx.fillRect(d.side ? d.x - 28 : d.x + 20, d.y - 3, 8, 6);
    } else if (d.type === 'sign') {
      ctx.fillStyle = '#5c6470'; ctx.fillRect(d.x - 1, d.y, 2, 12);
      ctx.fillStyle = '#1e6fd9'; ctx.beginPath(); ctx.arc(d.x, d.y - 2, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(d.x, d.y - 2, 8.5, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(d.x, d.y - 9); ctx.lineTo(d.x + 5, d.y - 3); ctx.lineTo(d.x + 2, d.y - 3); ctx.lineTo(d.x + 2, d.y + 4); ctx.lineTo(d.x - 2, d.y + 4); ctx.lineTo(d.x - 2, d.y - 3); ctx.lineTo(d.x - 5, d.y - 3); ctx.closePath(); ctx.fill();
    }
  };

  const spawn = () => {
    const pool = ['cone', 'hole', 'car', 'car'];
    if (t > 6) pool.push('truck', 'oil', 'works');
    if (t > 12) pool.push('tractor', 'deer', 'ducks');
    if (t > 25) pool.push('car', 'truck', 'deer');
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const count = t > 22 && Math.random() < 0.35 ? 2 : 1; // jamais les 3 voies bloquées
    for (let i = 0; i < count; i++) {
      const type = pick(pool);
      const [w, h] = SIZE[type];
      const o = { type, x: laneX(lanes[i]), y: -60, w, h, rel: 1, color: pick(CAR_COLORS) };
      if (type === 'car' || type === 'truck') o.rel = 0.55;
      if (type === 'tractor') o.rel = 0.32;
      if (type === 'works') o.w = road.lane - 14;
      if (type === 'deer' || type === 'ducks') { // traversent la route
        const fromLeft = Math.random() < 0.5;
        o.x = fromLeft ? road.x - 30 : road.x + road.w + 30;
        o.vx = (fromLeft ? 1 : -1) * (type === 'deer' ? rand(110, 150) : rand(45, 60));
        o.y = -20;
        objs.push(o); return;
      }
      objs.push(o);
    }
  };
  const spawnPickup = (type) => objs.push({ type, x: laneX(Math.floor(Math.random() * 3)), y: -40, w: SIZE[type][0], h: SIZE[type][1], rel: 1 });

  const hit = (why) => {
    if (t < hitUntil) return;
    lives--; hits++; hitUntil = t + 1.4;
    if (carried > 0 && lives < 50) { carried--; pending++; say('-1 colis', player.x, player.y - 50, '#d92d20'); }
    else say(why || 'Aïe !', player.x, player.y - 50, '#d92d20');
    if (navigator.vibrate) navigator.vibrate(120);
    root.classList.remove('is-shake'); void root.offsetWidth; root.classList.add('is-shake');
    if (lives <= 0) end(false, 'crash');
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
    veil.style.opacity = (night * 0.95).toFixed(3);
    document.body.classList.toggle('is-night', night > 0.45);
    speed = 290 + Math.min(1, t / DURATION) * 250;
    scroll = (scroll + speed * dt) % 60;
    dist += speed * dt;
    // Pilotage (sur l'huile : la voiture glisse et répond moins)
    if (keys.left) player.tx -= 420 * dt;
    if (keys.right) player.tx += 420 * dt;
    const min = road.x + 20, max = road.x + road.w - 20;
    player.tx = Math.max(min, Math.min(max, player.tx));
    const slide = t < slideUntil;
    player.x += (player.tx - player.x) * Math.min(1, dt * (slide ? 2.5 : 12)) + (slide ? Math.sin(t * 14) * 110 * dt : 0);
    player.x = Math.max(min, Math.min(max, player.x));
    // Péages, colis, café, obstacles, décor
    if (tollsLeft.length && t >= tollsLeft[0]) { tollsLeft.shift(); objs.push({ type: 'toll', y: -40, rel: 1, open: Math.floor(Math.random() * 3) }); nextSpawn = t + 1.6; }
    const nearToll = tollsLeft.length && tollsLeft[0] - t < 1.4;
    if (pending > 0 && t >= nextParcel && t < DURATION - 3 && !nearToll) { pending--; spawnPickup('parcel'); nextParcel = t + rand(2.5, 4); }
    if (t >= nextSpawn && !nearToll && t < DURATION - 2) {
      if (lives < 3 && Math.random() < 0.08) spawnPickup('coffee'); else spawn();
      nextSpawn = t + Math.max(0.5, 1.1 - t / 90) + Math.random() * 0.4;
    }
    nextDecor -= speed * dt;
    if (nextDecor <= 0) { addDecor(-40); nextDecor = 70; }
    decor.forEach((d) => { d.y += speed * dt; });
    decor = decor.filter((d) => d.y < H + 60);

    const pw = 30, ph = 50;
    objs.forEach((o) => {
      o.y += speed * o.rel * dt;
      if (o.vx) o.x += o.vx * dt;
      if (o.type === 'toll') {
        if (!o.checked && o.y > player.y - 4) {
          o.checked = true;
          const lane = Math.floor((player.x - road.x) / road.lane);
          if (lane !== o.open) hit('Barrière !'); else { dodged++; say('Péage OK', player.x, player.y - 50, '#3f7d17'); }
        }
        return;
      }
      const cx = o.type === 'ducks' ? o.x - Math.sign(o.vx) * 24 : o.x;
      const overlap = Math.abs(cx - player.x) < (o.w + pw) / 2 - 6 && Math.abs(o.y - player.y) < (o.h + ph) / 2 - 8;
      if (!o.done && overlap) {
        o.done = true;
        if (o.type === 'parcel') { o.gone = true; carried++; say(`+1 colis (${carried}/${PARCELS})`, player.x, player.y - 50, '#3f7d17'); }
        else if (o.type === 'coffee') { o.gone = true; lives = Math.min(3, lives + 1); say('Pause café +1', player.x, player.y - 50, '#3f7d17'); }
        else if (o.type === 'oil') { slideUntil = t + 1.4; say('Ça glisse !', player.x, player.y - 50, '#5b4b8a'); }
        else hit();
      }
      if (!o.done && o.y - o.h / 2 > player.y + ph / 2) {
        o.done = true;
        if (o.type === 'parcel') { pending++; say('Colis manqué', o.x, player.y - 20, '#b45309'); } // il réapparaîtra plus loin
        else if (o.type !== 'coffee') dodged++;
      }
    });
    objs = objs.filter((o) => !o.gone && o.y < H + 140 && (!o.vx || (o.x > -80 && o.x < W + 80)));
    texts.forEach((x) => { x.life -= dt * 0.9; x.y -= 30 * dt; });
    texts = texts.filter((x) => x.life > 0);
    if (state === 'play' && t >= DURATION) { if (carried >= PARCELS) end(true); else end(false, 'parcels'); }
    hud();
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // Herbe low-poly et route qui défilent ensemble
    if (!grassPat) { grassPat = ctx.createPattern(grassTile, 'repeat'); asphaltPat = ctx.createPattern(asphaltTile, 'repeat'); }
    const off = (dist % 96);
    ctx.save(); ctx.translate(0, off); ctx.fillStyle = grassPat; ctx.fillRect(0, -96, W, H + 192); ctx.restore();
    decor.forEach(drawDecor);
    // Ombre de la chaussée, asphalte, lignes de rive blanches, pointillés jaunes
    ctx.fillStyle = 'rgba(30,60,45,.25)'; ctx.fillRect(road.x - 14, 0, 6, H);
    ctx.save(); ctx.translate(0, dist % 64); ctx.fillStyle = asphaltPat; ctx.fillRect(road.x - 8, -64, road.w + 16, H + 128); ctx.restore();
    ctx.fillStyle = C.edge; ctx.fillRect(road.x + 4, 0, 3, H); ctx.fillRect(road.x + road.w - 7, 0, 3, H);
    ctx.fillStyle = C.line;
    for (let i = 1; i < 3; i++) for (let y = -60 + scroll; y < H; y += 60) ctx.fillRect(road.x + road.lane * i - 2, y, 4, 26);
    // Glissières jaunes avec poteaux
    ctx.fillStyle = C.rail; ctx.fillRect(road.x - 10, 0, 3, H); ctx.fillRect(road.x + road.w + 7, 0, 3, H);
    for (let y = -40 + (dist % 40); y < H; y += 40) { ctx.fillStyle = '#c99a14'; ctx.fillRect(road.x - 12, y, 7, 4); ctx.fillRect(road.x + road.w + 5, y, 7, 4); }
    objs.forEach((o) => { if (o.type !== 'toll') DRAW[o.type](o); });

    // Nuit : obscurité découpée par les phares et les lampadaires
    if (night > 0.01) {
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, W, H);
      sctx.fillStyle = `rgba(2, 6, 16, ${0.9 * night})`;
      sctx.fillRect(0, 0, W, H);
      sctx.globalCompositeOperation = 'destination-out';
      const cut = (x, y, r, a) => { const g = sctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); sctx.fillStyle = g; sctx.beginPath(); sctx.arc(x, y, r, 0, 7); sctx.fill(); };
      decor.forEach((d) => { if (d.type === 'lamp') cut(d.side ? d.x - 26 : d.x + 26, d.y, 85, 0.6); });
      // Faisceau des phares : trapèze adouci + halo autour de la voiture
      const g = sctx.createLinearGradient(0, player.y - 30, 0, player.y - 330);
      g.addColorStop(0, 'rgba(0,0,0,.97)'); g.addColorStop(0.7, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = g;
      sctx.beginPath(); sctx.moveTo(player.x - 14, player.y - 28); sctx.lineTo(player.x - 110, player.y - 330); sctx.lineTo(player.x + 110, player.y - 330); sctx.lineTo(player.x + 14, player.y - 28); sctx.closePath(); sctx.fill();
      cut(player.x, player.y, 55, 0.7);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(shade, 0, 0); ctx.restore();
      // Catadioptres des lignes, lampadaires, feux des véhicules, yeux qui brillent, colis lumineux
      ctx.save(); ctx.globalAlpha = night * 0.85; ctx.fillStyle = '#e8f1ff';
      for (let i = 1; i < 3; i++) for (let y = -60 + scroll; y < H; y += 60) { ctx.beginPath(); ctx.arc(road.x + road.lane * i, y + 15, 1.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = C.red;
      for (let y = -60 + scroll; y < H; y += 120) { ctx.beginPath(); ctx.arc(road.x + 2, y, 1.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(road.x + road.w - 2, y, 1.6, 0, 7); ctx.fill(); }
      ctx.restore();
      decor.forEach((d) => { if (d.type === 'lamp') glow(d.side ? d.x - 22 : d.x + 22, d.y, 3, '#fff1c1', night); });
      objs.forEach((o) => LIGHTS[o.type]?.(o));
      ctx.save(); ctx.globalAlpha = night * 0.28; ctx.globalCompositeOperation = 'lighter';
      const h = ctx.createLinearGradient(0, player.y - 30, 0, player.y - 300);
      h.addColorStop(0, 'rgba(255,240,190,.9)'); h.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.moveTo(player.x - 12, player.y - 28); ctx.lineTo(player.x - 95, player.y - 300); ctx.lineTo(player.x + 95, player.y - 300); ctx.lineTo(player.x + 12, player.y - 28); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Péages éclairés, voiture du joueur (clignote après un choc), messages
    objs.forEach((o) => { if (o.type === 'toll') DRAW.toll(o); });
    if (!(t < hitUntil && Math.floor(t * 10) % 2)) {
      drawCar(player.x, player.y, C.car);
      if (carried) { ctx.fillStyle = '#c98a4b'; for (let k = 0; k < Math.min(carried, 6); k++) { rr(ctx, player.x - 9 + (k % 2) * 10, player.y - 4 + Math.floor(k / 2) * 7, 8, 6, 1.5); ctx.fill(); } }
      if (night > 0.3) { glow(player.x - 7, player.y + 27, 2.2, C.red, night); glow(player.x + 7, player.y + 27, 2.2, C.red, night); }
    }
    texts.forEach((x) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, x.life); ctx.font = '700 15px "DM Sans", sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = night > 0.5 ? 'rgba(3,8,20,.8)' : 'rgba(255,255,255,.9)'; ctx.strokeText(x.text, x.x, x.y);
      ctx.fillStyle = night > 0.5 && x.color === C.navy ? '#fff' : x.color; ctx.fillText(x.text, x.x, x.y); ctx.restore();
    });
  };

  // ---------- Commandes ----------
  const pointer = (e) => { if (state !== 'play') return; const r = canvas.getBoundingClientRect(); player.tx = e.clientX - r.left; };
  canvas.addEventListener('pointerdown', (e) => { pointer(e); canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) pointer(e); });
  addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'a', 'q'].includes(e.key)) { keys.left = true; e.preventDefault(); }
    if (['ArrowRight', 'd'].includes(e.key)) { keys.right = true; e.preventDefault(); }
    if ((e.key === 'Enter' || e.key === ' ') && state !== 'play' && !e.target.closest('a, button')) { e.preventDefault(); start(nightMode); }
  });
  addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'a', 'q'].includes(e.key)) keys.left = false;
    if (['ArrowRight', 'd'].includes(e.key)) keys.right = false;
  });
  root.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => start(b.dataset.start === 'night')));
  addEventListener('resize', () => { const k = road.w ? (player.x - road.x) / road.w : 0.5; resize(); player.x = player.tx = road.x + k * road.w; player.y = H - 70; draw(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'play') state = 'pause';
    else if (!document.hidden && state === 'pause') { state = 'play'; last = performance.now(); raf = requestAnimationFrame(loop); }
  });

  if (location.hash === '#invincible') window.__albaGame = { objs: () => objs, player, road: () => road }; // tests automatisés
  resize(); for (let y = -40; y < H + 40; y += 70) addDecor(y);
  player.x = player.tx = laneX(1); player.y = H - 70; hud(); draw();
})();

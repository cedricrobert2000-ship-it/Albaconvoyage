/* ==========================================================================
   AlbA Demandes — moteur de devis (démo)
   1. Tarif automatique : distance × tarif au km selon le véhicule, minimum,
      remise volume, majoration urgence, options.
   2. Document de devis A4 (aperçu, impression / PDF), numéroté, avec TVA.
   La grille ci-dessous est un EXEMPLE à remplacer par les tarifs réels d'AlbA.
   ========================================================================== */
(() => {
  'use strict';
  const GRILLE = {
    parKm: { Citadine: 1.1, Berline: 1.2, 'SUV / 4x4': 1.3, Monospace: 1.3, 'Utilitaire léger': 1.45 },
    minimum: 98,          // € HT par véhicule
    remiseVolume: 0.1,    // -10 % à partir de 3 véhicules
    urgence: 0.2,         // +20 % si prise en charge sous 48 h
    tva: 0.2,
    options: {
      plaque: { label: 'Plaque W garage', prix: 0, note: 'offerte' },
      lavage: { label: 'Lavage avant livraison', prix: 25 },
      main: { label: 'Remise en main au client', prix: 30 },
      carburant: { label: 'Plein de carburant / recharge', prix: 20 },
    },
  };
  const SOCIETE = {
    nom: 'AlbA Convoyages',
    adresse: '9 avenue Alexandre Maistrasse, 92500 Rueil-Malmaison',
    contact: '07 89 62 17 61 · administratif@albaconvoyages.fr',
    legal: 'SIRET et TVA intracommunautaire : à compléter',
  };
  // Coordonnées des villes de la démo (en production : API Adresse / Google Distance Matrix)
  const VILLES = {
    Nanterre: [48.892, 2.207], Lille: [50.629, 3.057], Bordeaux: [44.838, -0.579], 'Rueil-Malmaison': [48.877, 2.18],
    Lyon: [45.764, 4.836], Grenoble: [45.188, 5.725], Versailles: [48.805, 2.12], Orléans: [47.903, 1.909],
    Marseille: [43.296, 5.37], Paris: [48.857, 2.352], Rennes: [48.117, -1.678], Nantes: [47.218, -1.554],
    Angers: [47.478, -0.563], Tours: [47.394, 0.685], Caen: [49.182, -0.37], Rouen: [49.443, 1.1],
    'Saint-Denis': [48.936, 2.357], Strasbourg: [48.573, 7.752], Toulouse: [43.605, 1.444], Montpellier: [43.611, 3.877],
  };
  const distance = (a, b) => {
    const p = VILLES[a], q = VILLES[b];
    if (!p || !q) return 300;
    const r = Math.PI / 180;
    const h = Math.sin(((q[0] - p[0]) * r) / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin(((q[1] - p[1]) * r) / 2) ** 2;
    return Math.round((12742 * Math.asin(Math.sqrt(h)) * 1.25) / 5) * 5; // vol d'oiseau × 1,25 ≈ route
  };
  const round5 = (n) => Math.round(n / 5) * 5;
  const urgent = (iso) => (new Date(iso + 'T00:00:00') - new Date()) / 86400000 < 2;

  // Calcul complet du devis à partir de la demande et des choix de Carla
  function compute(d, choix = {}) {
    const km = choix.km ?? distance(d.depart, d.arrivee);
    const nb = Math.max(1, d.nb || 1);
    const tarifKm = GRILLE.parKm[d.vehicule] ?? 1.2;
    const isUrgent = choix.urgence ?? urgent(d.date);
    let unitaire = choix.unitaire ?? Math.max(GRILLE.minimum, round5(km * tarifKm * (isUrgent ? 1 + GRILLE.urgence : 1)));
    const lignes = [{ label: `Convoyage ${d.depart} → ${d.arrivee} (≈ ${km} km) · ${d.vehicule}${d.modele ? ` ${d.modele}` : ''}`, detail: `Assurance tous risques, état des lieux photo, suivi GPS${isUrgent ? ' · prise en charge urgente (48 h)' : ''}`, qte: nb, pu: unitaire }];
    Object.entries(GRILLE.options).forEach(([k, o]) => { if (choix.options?.[k]) lignes.push({ label: o.label, detail: o.note || '', qte: nb, pu: o.prix }); });
    let ht = lignes.reduce((s, l) => s + l.qte * l.pu, 0);
    let remise = 0;
    if (nb >= 3) { remise = round5(ht * GRILLE.remiseVolume); ht -= remise; }
    const tva = Math.round(ht * GRILLE.tva * 100) / 100;
    return { km, nb, tarifKm, isUrgent, unitaire, lignes, remise, ht, tva, ttc: Math.round((ht + tva) * 100) / 100 };
  }

  const eur = (n) => `${Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dateFr = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  // Document A4 (autonome : utilisé pour l'aperçu et pour l'impression / PDF)
  function html(d, q, meta) {
    const lignes = q.lignes.map((l) => `<tr><td><strong>${esc(l.label)}</strong>${l.detail ? `<small>${esc(l.detail)}</small>` : ''}</td><td>${l.qte}</td><td>${l.pu ? eur(l.pu) : 'Offert'}</td><td>${l.pu ? eur(l.qte * l.pu) : '—'}</td></tr>`).join('');
    return `<article class="qdoc">
      <header class="qdoc__head">
        <div><img src="assets/logo-alba-260.webp" alt="AlbA Convoyages" width="130" height="52"><p>${esc(SOCIETE.adresse)}<br>${esc(SOCIETE.contact)}</p></div>
        <div class="qdoc__num"><span>DEVIS</span><strong>${esc(meta.num)}</strong><p>Émis le ${dateFr(meta.date)}<br>Valable jusqu'au ${dateFr(meta.date + 30 * 86400000)}</p></div>
      </header>
      <section class="qdoc__parties">
        <div><span>Client</span><p><strong>${esc(d.societe || d.nom)}</strong><br>${d.societe ? `${esc(d.nom)}<br>` : ''}${esc(d.email)}<br>${esc(d.tel)}</p></div>
        <div><span>Mission</span><p><strong>${esc(d.depart)} → ${esc(d.arrivee)}</strong><br>Prise en charge souhaitée : ${new Date(d.date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}<br>${esc(d.vehicule)}${d.nb > 1 ? ` × ${d.nb}` : ''}${d.immat ? ` · ${esc(d.immat)}` : ''}</p></div>
      </section>
      <table class="qdoc__table"><thead><tr><th>Désignation</th><th>Qté</th><th>Prix unit. HT</th><th>Total HT</th></tr></thead><tbody>${lignes}</tbody></table>
      <div class="qdoc__totals">
        ${q.remise ? `<p><span>Remise volume (${q.nb} véhicules)</span><span>− ${eur(q.remise)}</span></p>` : ''}
        <p><span>Total HT</span><span>${eur(q.ht)}</span></p>
        <p><span>TVA 20 %</span><span>${eur(q.tva)}</span></p>
        <p class="qdoc__ttc"><span>Total TTC</span><span>${eur(q.ttc)}</span></p>
      </div>
      <section class="qdoc__terms">
        <p><strong>Inclus :</strong> convoyeur professionnel, assurance circulation tous risques, états des lieux photographiques au départ et à l'arrivée, suivi GPS, interlocuteur dédié.</p>
        <p><strong>Conditions :</strong> paiement à 30 jours à réception de facture. Prix établis pour les adresses et dates indiquées ; toute attente ou modification fera l'objet d'un avenant.</p>
      </section>
      <footer class="qdoc__sign"><div><span>Bon pour accord</span><p>Date, nom et signature du client<br>précédés de la mention « lu et approuvé »</p></div><div class="qdoc__online">Ou acceptez en ligne en un clic depuis l'e-mail du devis.</div></footer>
      <p class="qdoc__legal">${esc(SOCIETE.nom)} · ${esc(SOCIETE.legal)}</p>
    </article>`;
  }

  // Styles du document, partagés par l'aperçu et la version imprimable
  const CSS = `.qdoc{font-family:"DM Sans",system-ui,sans-serif;color:#15181c;background:#fff;width:794px;min-height:1123px;padding:56px 60px;box-sizing:border-box;font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:28px}
.qdoc__head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding-bottom:22px;border-bottom:3px solid #a5c420}
.qdoc__head img{width:130px;height:auto}.qdoc__head p{margin:8px 0 0;color:#5b6470;font-size:12px}
.qdoc__num{text-align:right}.qdoc__num span{display:block;font-size:11px;letter-spacing:.14em;color:#1f8fe0;font-weight:700}.qdoc__num strong{display:block;font-size:24px;letter-spacing:-.02em}.qdoc__num p{margin:4px 0 0;color:#5b6470;font-size:12px}
.qdoc__parties{display:grid;grid-template-columns:1fr 1fr;gap:16px}.qdoc__parties div{padding:16px 18px;border-radius:12px;background:#f3f7fc}.qdoc__parties span,.qdoc__sign span{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#5b6470;font-weight:600}.qdoc__parties p{margin:6px 0 0}
.qdoc__table{width:100%;border-collapse:collapse}.qdoc__table th{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#5b6470;text-align:right;padding:8px 10px;border-bottom:1px solid #e4e8ed}.qdoc__table th:first-child,.qdoc__table td:first-child{text-align:left}
.qdoc__table td{padding:12px 10px;border-bottom:1px solid #e4e8ed;text-align:right;vertical-align:top;white-space:nowrap}.qdoc__table td:first-child{white-space:normal}.qdoc__table small{display:block;color:#5b6470;font-size:11px;margin-top:2px}
.qdoc__totals{margin-left:auto;width:300px;display:grid;gap:6px}.qdoc__totals p{display:flex;justify-content:space-between;margin:0}.qdoc__ttc{margin-top:6px!important;padding:12px 14px;border-radius:10px;background:#1f8fe0;color:#fff;font-size:16px;font-weight:700}
.qdoc__terms{display:grid;gap:6px;color:#3d4756;font-size:12px}.qdoc__terms p{margin:0}
.qdoc__sign{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:auto}.qdoc__sign>div:first-child{border:1px dashed #c9dcef;border-radius:12px;padding:14px 16px;min-height:110px}.qdoc__sign p{margin:6px 0 0;color:#5b6470;font-size:11px}
.qdoc__online{display:grid;place-items:center;text-align:center;border-radius:12px;background:#f1f7df;color:#4f6110;font-weight:600;padding:14px}
.qdoc__legal{margin:0;text-align:center;color:#8a93a0;font-size:10px}`;

  // Impression / « Enregistrer en PDF » dans une fenêtre dédiée
  function print(d, q, meta) {
    const w = window.open('', '_blank');
    if (!w) return false;
    const base = location.href.replace(/[^/]*(#.*)?$/, '');
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(meta.num)} — ${esc(d.societe || d.nom)}</title><base href="${base}">
      <link rel="stylesheet" href="theme.css"><style>@page{size:A4;margin:0}body{margin:0;background:#e9eef4}${CSS}.qdoc{margin:20px auto;box-shadow:0 10px 40px rgba(0,0,0,.15)}@media print{body{background:#fff}.qdoc{margin:0;box-shadow:none}}</style></head>
      <body>${html(d, q, meta)}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close();
    return true;
  }

  window.AlbaDevis = { GRILLE, compute, html, print, CSS, eur, distance };
})();

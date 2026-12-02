/* ==========================================================================
   AlbA Demandes — app équipe (démo, données fictives enregistrées localement)
   En production : demandes reçues via Netlify Forms, connexion par lien e-mail.
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const I = (id) => `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${id}"/></svg>`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'alba-demo-v3';

  /* ---------- Données ---------- */
  const P = {
    flotte: { label: 'Gestionnaire de flotte', ico: 'layers' },
    concession: { label: 'Concession / garage', ico: 'car' },
    loueur: { label: 'Loueur / assureur', ico: 'key' },
    particulier: { label: 'Particulier', ico: 'user-check' },
  };
  const S = { nouveau: 'Nouveau', relance: 'À relancer', devis: 'Devis envoyé', gagne: 'Accepté', perdu: 'Perdu' };
  const ago = (min) => Date.now() - min * 60000;
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const seed = () => ({
    demandes: [
      { id: 'd1', profil: 'flotte', societe: 'Flotte Exemple Services', nom: 'Julien Morel', email: 'j.morel@exemple.fr', tel: '06 11 22 33 44', depart: 'Nanterre', cpD: '92000', arrivee: 'Lille', cpA: '59000', date: day(3), vehicule: 'Berline', nb: 3, modele: 'Peugeot 508', immat: 'GH-412-KL', moteur: 'Hybride', message: '3 restitutions LLD, clés disponibles au parking du siège.', statut: 'nouveau', lu: false, recu: ago(12), notes: [] },
      { id: 'd2', profil: 'particulier', nom: 'Claire Dubois', email: 'claire.dubois@exemple.fr', tel: '07 55 66 77 88', depart: 'Bordeaux', cpD: '33000', arrivee: 'Rueil-Malmaison', cpA: '92500', date: day(6), vehicule: 'SUV / 4x4', nb: 1, modele: 'Toyota RAV4', immat: '', moteur: 'Hybride', message: 'Achat chez un particulier, vendeur disponible le samedi.', statut: 'nouveau', lu: false, recu: ago(48), notes: [] },
      { id: 'd3', profil: 'loueur', societe: 'Loc Démo Mobilité', nom: 'Thomas Girard', email: 't.girard@exemple.fr', tel: '06 98 76 54 32', depart: 'Lyon', cpD: '69003', arrivee: 'Grenoble', cpA: '38000', date: day(1), vehicule: 'Utilitaire léger', nb: 1, modele: 'Renault Master', immat: 'EK-908-AB', moteur: 'Diesel', message: 'Véhicule de remplacement, urgent.', statut: 'relance', lu: true, recu: ago(60 * 26), prix: 340, notes: [{ t: ago(60 * 25), txt: 'Devis envoyé · 340 € HT', type: 'mail' }, { t: ago(120), txt: 'Pas de réponse, rappeler demain matin.', type: 'note' }] },
      { id: 'd4', profil: 'concession', societe: 'Garage Démo Automobiles', nom: 'Nadia Benali', email: 'n.benali@exemple.fr', tel: '01 23 45 67 89', depart: 'Versailles', cpD: '78000', arrivee: 'Orléans', cpA: '45000', date: day(2), vehicule: 'Citadine', nb: 1, modele: 'Renault Clio', immat: 'FR-203-PL', moteur: 'Essence', message: 'Livraison client avec mise en main.', statut: 'devis', lu: true, recu: ago(60 * 5), prix: 285, notes: [{ t: ago(60 * 4), txt: 'Devis envoyé · 285 € HT', type: 'mail' }] },
      { id: 'd5', profil: 'particulier', nom: 'Marc Petit', email: 'marc.petit@exemple.fr', tel: '06 12 98 34 76', depart: 'Marseille', cpD: '13001', arrivee: 'Paris', cpA: '75015', date: day(9), vehicule: 'Berline', nb: 1, modele: 'BMW Série 3', immat: 'DL-551-TR', moteur: 'Essence', message: '', statut: 'devis', lu: true, recu: ago(60 * 52), prix: 935, relanceAt: ago(30), notes: [{ t: ago(60 * 50), txt: 'Devis envoyé · 935 € HT', type: 'mail' }] },
      { id: 'd6', profil: 'flotte', societe: 'Parc Pro Exemple', nom: 'Sandrine Lefèvre', email: 's.lefevre@exemple.fr', tel: '06 44 55 66 77', depart: 'Rennes', cpD: '35000', arrivee: 'Nantes', cpA: '44000', date: day(-2), vehicule: 'Berline', nb: 5, modele: 'Skoda Octavia', immat: '', moteur: 'Diesel', message: 'Transfert inter-sites mensuel.', statut: 'gagne', lu: true, recu: ago(60 * 24 * 4), prix: 1150, notes: [{ t: ago(60 * 24 * 4), txt: 'Devis envoyé · 1 150 € HT', type: 'mail' }, { t: ago(60 * 24 * 3), txt: 'Devis accepté par téléphone 🎉', type: 'phone' }] },
      { id: 'd7', profil: 'concession', societe: 'Auto Exemple Distribution', nom: 'Hugo Fontaine', email: 'h.fontaine@exemple.fr', tel: '02 40 11 22 33', depart: 'Angers', cpD: '49000', arrivee: 'Tours', cpA: '37000', date: day(-5), vehicule: 'SUV / 4x4', nb: 2, modele: 'Kia Sportage', immat: '', moteur: 'Électrique', message: '', statut: 'perdu', lu: true, recu: ago(60 * 24 * 8), prix: 420, notes: [{ t: ago(60 * 24 * 6), txt: 'Client parti chez un concurrent (prix).', type: 'note' }] },
    ],
    convoyeurs: [
      { id: 'c1', nom: 'Karim Haddad', ville: 'Nanterre', tel: '06 21 43 65 87', email: 'k.haddad@exemple.fr', assurance: true, kbis: true, statut: 'nouveau', lu: false, recu: ago(90), notes: [] },
      { id: 'c2', nom: 'Laura Vincent', ville: 'Lyon', tel: '07 31 42 53 64', email: 'l.vincent@exemple.fr', assurance: false, kbis: true, statut: 'relance', lu: true, recu: ago(60 * 24 * 2), notes: [{ t: ago(60 * 24), txt: "Infos sur l'assurance circulation envoyées.", type: 'mail' }] },
    ],
    reglages: { mail: true, push: true },
  });
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { db = seed(); }
  const D = window.AlbaDevis;
  const nextNum = () => { db.seq = (db.seq || 41) + 1; return `DEV-${new Date().getFullYear()}-${String(db.seq).padStart(4, '0')}`; };
  db.demandes.forEach((d) => {
    if (d.prix && !d.devis) {
      const sent = d.notes.find((n) => /Devis envoyé/.test(n.txt))?.t || d.recu;
      d.devis = [{ num: nextNum(), date: sent, choix: { unitaire: Math.round(d.prix / (d.nb || 1)) }, ht: d.prix, statut: d.statut === 'gagne' ? 'accepte' : 'envoye' }];
    }
  });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} badges(); };

  const timeAgo = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "À l'instant";
    if (m < 60) return `${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? 'Hier' : `${d} j`;
  };
  const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const euro = (n) => `${Number(n).toLocaleString('fr-FR')} € HT`;
  const first = (n) => n.split(' ')[0];
  const initials = (n) => n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const aTraiter = () => db.demandes.filter((d) => d.statut === 'nouveau' || d.statut === 'relance');

  function badges() {
    $$('[data-badge="demandes"]').forEach((b) => { b.textContent = db.demandes.some((d) => !d.lu) ? ' ' : ''; });
    $$('[data-badge="convoyeurs"]').forEach((b) => { b.textContent = db.convoyeurs.some((d) => !d.lu) ? ' ' : ''; });
    $$('[data-count-badge="demandes"]').forEach((b) => { const n = db.demandes.filter((d) => !d.lu).length; b.textContent = n || ''; });
    $$('[data-count-badge="convoyeurs"]').forEach((b) => { const n = db.convoyeurs.filter((d) => !d.lu).length; b.textContent = n || ''; });
    const n = db.demandes.filter((d) => !d.lu).length;
    document.title = `${n ? `(${n}) ` : ''}AlbA Demandes`;
  }

  /* ---------- Compteurs animés ---------- */
  const countUp = (root) => $$('[data-count]', root).forEach((el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (reduce) { el.textContent = target.toLocaleString('fr-FR') + suffix; return; }
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1100);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4))).toLocaleString('fr-FR') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- En-tête (texte sur le fond animé) ---------- */
  function heroHome() {
    const n = aTraiter().length;
    const h = new Date().getHours();
    const hello = h < 18 ? 'Bonjour' : 'Bonsoir';
    return `<h1>${hello} Carla,<span class="ghost">${n ? `${n} demande${n > 1 ? 's' : ''} à traiter` : 'tout est à jour ✨'}</span></h1>
      <div class="kpis"><span class="kpi"><strong data-count="${db.demandes.filter((d) => d.statut === 'nouveau').length}">0</strong>nouvelles</span><span class="kpi"><strong data-count="${db.demandes.filter((d) => d.statut === 'devis').length}">0</strong>devis en attente</span><span class="kpi"><strong data-count="${db.demandes.length}">0</strong>ce mois</span></div>`;
  }
  const heroTitle = (title, ghost) => `<h1>${title}<span class="ghost">${ghost}</span></h1>`;
  const heroBack = (href, label) => `<a class="top__back" href="${href}">${I('arrow-l')}${label}</a>`;

  /* ---------- Demandes ---------- */
  let filtre = 'traiter';
  let q = '';
  const FILTRES = { traiter: ['À traiter', (d) => d.statut === 'nouveau' || d.statut === 'relance'], devis: ['Devis envoyés', (d) => d.statut === 'devis'], fini: ['Terminées', (d) => d.statut === 'gagne' || d.statut === 'perdu'] };

  function itemDemande(d, i, sel) {
    return `<a class="item ${d.lu ? '' : 'is-unread'} ${sel === d.id ? 'is-selected' : ''}" href="#/demandes/${d.id}" style="--i:${i}">
      <span class="item__avatar p-${d.profil}">${initials(d.societe || d.nom)}</span>
      <span class="item__body"><span class="item__name">${esc(d.societe || d.nom)}</span><span class="item__route">${esc(d.depart)} ${I('arrow-r')} ${esc(d.arrivee)}<span class="item__date"> · ${fmtDate(d.date)}</span></span></span>
      <span class="item__side"><time>${timeAgo(d.recu)}</time><span class="pill s-${d.statut}">${S[d.statut]}</span></span>
    </a>`;
  }
  function viewDemandes(sel) {
    const list = db.demandes.filter(FILTRES[filtre][1]).filter((d) => !q || `${d.nom} ${d.societe || ''} ${d.depart} ${d.arrivee}`.toLowerCase().includes(q)).sort((a, b) => b.recu - a.recu);
    return `<div class="toolbar">
        <div class="seg" role="toolbar" aria-label="Filtrer">${Object.entries(FILTRES).map(([k, [l, f]]) => `<button type="button" data-filter="${k}" aria-pressed="${filtre === k}">${l}<span>${db.demandes.filter(f).length}</span></button>`).join('')}</div>
        <label class="search">${I('compass')}<span class="sr-only">Rechercher</span><input class="input" type="search" placeholder="Rechercher…" value="${esc(q)}" data-search></label>
      </div>
      <div class="list">${list.length ? list.map((d, i) => itemDemande(d, i, sel)).join('') : `<div class="empty">${I('check-circle')}<p>Rien ici pour le moment.</p></div>`}</div>`;
  }

  function feed(notes) {
    if (!notes.length) return '<p class="muted" style="font-size:14px">Aucune action pour le moment.</p>';
    const ic = { mail: 'mail', phone: 'phone', note: 'clipboard', whatsapp: 'chat' };
    return `<ul class="feed">${[...notes].reverse().map((n) => `<li><span class="ico">${I(ic[n.type] || 'clipboard')}</span><span>${esc(n.txt)}<small>${timeAgo(n.t)} · Carla</small></span></li>`).join('')}</ul>`;
  }
  const noteForm = () => `<form class="note" data-note><input class="input" name="note" placeholder="Ajouter une note…" autocomplete="off"><button type="submit" aria-label="Ajouter la note">${I('arrow-r')}</button></form>`;

  function viewDemande(d) {
    const steps = [['nouveau', 'Reçue'], ['devis', 'Devis envoyé'], ['gagne', 'Accepté']];
    const level = { nouveau: 0, relance: 1, devis: 1, gagne: 2, perdu: 1 }[d.statut];
    const wa = `https://wa.me/33${d.tel.replace(/\D/g, '').slice(1)}?text=${encodeURIComponent(`Bonjour ${first(d.nom)}, c'est Carla d'AlbA Convoyages au sujet de votre convoyage ${d.depart} → ${d.arrivee}.`)}`;
    return `<article class="detail">
      <div class="detail__col">
        <section class="trip">
          <div class="grain"></div>
          <div class="trip__tags"><span class="pill">${P[d.profil].label}</span><span class="pill">${S[d.statut]}</span></div>
          <div class="trip__route"><span class="trip__city">${esc(d.depart)}<small>${esc(d.cpD)}</small></span><span class="trip__line" aria-hidden="true"></span><span class="trip__city">${esc(d.arrivee)}<small>${esc(d.cpA)}</small></span></div>
          <div class="trip__facts"><span>${I('calendar')}${fmtDate(d.date)}</span><span>${I('car')}${esc(d.vehicule)}${d.nb > 1 ? ` × ${d.nb}` : ''}</span><span>${I('euro')}${d.prix ? euro(d.prix) : `Tarif conseillé ${euro(D.compute(d).ht)}`}</span></div>
        </section>
        <div class="actions">
          <a class="action" href="tel:${d.tel.replace(/\s/g, '')}" data-log="phone"><span class="action__ico">${I('phone')}</span>Appeler</a>
          <a class="action" href="${wa}" target="_blank" rel="noopener" data-log="whatsapp"><span class="action__ico">${I('chat')}</span>WhatsApp</a>
          <button class="action" type="button" data-action="reply"><span class="action__ico">${I('mail')}</span>E-mail</button>
          <button class="action action--primary" type="button" data-action="quote"><span class="action__ico">${I('euro')}</span>${d.devis?.length ? 'Nouveau devis' : 'Faire le devis'}</button>
        </div>
        ${docs(d)}
        <section class="block"><p class="block__title">Avancement</p>
          <div class="progress ${d.statut === 'gagne' ? 'progress--won' : ''}">${steps.map(([k, l], i) => `<button type="button" data-status="${k}" class="${i <= level ? 'is-done' : ''}">${l}</button>`).join('')}</div>
          <div class="progress-alt"><button type="button" class="a-relance" data-status="relance" aria-pressed="${d.statut === 'relance'}">À relancer</button><button type="button" class="a-perdu" data-status="perdu" aria-pressed="${d.statut === 'perdu'}">Perdu</button></div>
        </section>
        ${d.message ? `<section class="block"><p class="block__title">Message du client</p><p class="quote">${esc(d.message)}</p></section>` : ''}
      </div>
      <div class="detail__col">
        <section class="block"><p class="block__title">Contact</p><dl class="rows"><div><dt>Nom</dt><dd>${esc(d.nom)}</dd></div>${d.societe ? `<div><dt>Société</dt><dd>${esc(d.societe)}</dd></div>` : ''}<div><dt>Téléphone</dt><dd>${esc(d.tel)}</dd></div><div><dt>E-mail</dt><dd>${esc(d.email)}</dd></div></dl></section>
        <section class="block"><p class="block__title">Véhicule</p><dl class="rows"><div><dt>Modèle</dt><dd>${esc(d.modele || '—')}</dd></div><div><dt>Immatriculation</dt><dd>${esc(d.immat || '—')}</dd></div><div><dt>Motorisation</dt><dd>${esc(d.moteur || '—')}</dd></div></dl></section>
        <section class="block"><p class="block__title">Suivi</p>${feed(d.notes)}${noteForm()}</section>
      </div>
    </article>`;
  }

  /* ---------- Devis générés ---------- */
  const QS = { brouillon: 'Brouillon', envoye: 'Envoyé', accepte: 'Accepté' };
  function docs(d) {
    if (!d.devis?.length) return '';
    return `<section class="block"><p class="block__title">Devis</p><div class="qdocs">${d.devis.slice().reverse().map((q) => `
      <div class="qdocs__item"><span class="qdocs__ico">${I('file')}</span><span><strong>${q.num}</strong><small>${new Date(q.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} · ${euro(q.ht)} · <span class="qs-${q.statut}">${QS[q.statut]}</span>${q.relance && q.statut === 'envoye' ? ' · relance auto prévue' : ''}</small></span>
        <span class="qdocs__btns"><button type="button" data-action="pdf" data-num="${q.num}" aria-label="Télécharger ${q.num}">${I('upload')}</button>${q.statut === 'envoye' ? `<button type="button" data-action="accept" data-num="${q.num}" class="qdocs__accept">Simuler l'accord client</button>` : ''}</span></div>`).join('')}</div></section>`;
  }
  const printDoc = (d, q) => { if (!D.print(d, D.compute(d, q.choix), q)) toast('Fenêtre bloquée', 'Autorisez les fenêtres pour télécharger le PDF.'); };

  function openQuote(d) {
    const num = `DEV-${new Date().getFullYear()}-${String((db.seq || 41) + 1).padStart(4, '0')}`; // attribué à l'enregistrement
    const choix = { options: { plaque: d.profil !== 'particulier' }, relance: true };
    const auto = D.compute(d);
    choix.km = auto.km; choix.urgence = auto.isUrgent;
    const render = (panel) => {
      const q = D.compute(d, choix);
      const meta = { num, date: Date.now() };
      panel.innerHTML = `<span class="sheet-modal__grip"></span>
        <div class="sheet-modal__head"><h2>Devis ${num}</h2><button class="close" type="button" data-close aria-label="Fermer">${I('x')}</button></div>
        <p class="qauto">${I('zap')}Calculé automatiquement : ${q.km} km × ${D.eur(q.tarifKm)}/km (${esc(d.vehicule)})${q.isUrgent ? ' · urgence +20 %' : ''}${q.nb >= 3 ? ' · remise volume −10 %' : ''}. Tout reste modifiable.</p>
        <div class="qcalc">
          <label class="qrow"><span>Distance</span><span class="qin"><input type="number" min="1" step="5" value="${q.km}" data-q="km"> km</span></label>
          <label class="qrow"><span>Prix par véhicule (HT)</span><span class="qin"><input type="number" min="0" step="5" value="${q.unitaire}" data-q="unitaire"> €</span></label>
          <label class="setting"><span>Prise en charge urgente (48 h)<small>+20 %, détecté selon la date souhaitée</small></span><span class="toggle"><input type="checkbox" data-q="urgence" ${q.isUrgent ? 'checked' : ''}><span></span></span></label>
          ${Object.entries(D.GRILLE.options).map(([k, o]) => `<label class="setting"><span>${o.label}<small>${o.prix ? `${D.eur(o.prix)} HT par véhicule` : o.note}</small></span><span class="toggle"><input type="checkbox" data-opt="${k}" ${choix.options[k] ? 'checked' : ''}><span></span></span></label>`).join('')}
        </div>
        <div class="qtotals"><p><span>Total HT</span><strong>${D.eur(q.ht)}</strong></p><p><span>TVA 20 %</span><span>${D.eur(q.tva)}</span></p><p class="qtotals__ttc"><span>Total TTC</span><strong>${D.eur(q.ttc)}</strong></p></div>
        <div class="qprev" aria-label="Aperçu du devis"><div class="qprev__doc">${D.html(d, q, meta)}</div></div>
        <label class="setting"><span>Relance automatique<small>E-mail de relance si pas de réponse sous 48 h</small></span><span class="toggle"><input type="checkbox" data-q="relance" ${choix.relance ? 'checked' : ''}><span></span></span></label>
        <button class="btn btn--block" type="button" data-send-quote><span>Envoyer le devis à ${esc(first(d.nom))}</span><span class="btn__tile">${I('arrow-ur')}</span></button>
        <div class="qsec"><button class="btn btn--simple btn--light" type="button" data-pdf>${I('upload')}Télécharger le PDF</button><a class="btn btn--simple btn--light" data-mailto href="#">${I('mail')}Ma messagerie</a></div>`;
      // Aperçu à l'échelle du panneau
      const prev = $('.qprev', panel);
      requestAnimationFrame(() => prev.style.setProperty('--s', String(prev.clientWidth / 794)));
      // Champs : recalcul en direct
      $$('[data-q], [data-opt]', panel).forEach((el) => el.addEventListener('change', () => {
        if (el.dataset.opt) choix.options[el.dataset.opt] = el.checked;
        else if (el.dataset.q === 'urgence') { choix.urgence = el.checked; delete choix.unitaire; }
        else if (el.dataset.q === 'relance') choix.relance = el.checked;
        else if (el.dataset.q === 'km') { choix.km = Math.max(1, Number(el.value) || 1); delete choix.unitaire; }
        else if (el.dataset.q === 'unitaire') choix.unitaire = Math.max(0, Number(el.value) || 0);
        const y = panel.scrollTop; render(panel); panel.scrollTop = y;
      }));
      const record = (statut) => {
        d.devis = d.devis || [];
        let r = d.devis.find((x) => x.num === num);
        const data = { num, date: Date.now(), choix: { ...choix, options: { ...choix.options } }, ht: q.ht, statut, relance: choix.relance };
        if (r) Object.assign(r, data); else { nextNum(); d.devis.push(r = data); }
        return r;
      };
      $('[data-pdf]', panel).addEventListener('click', () => { const r = record(d.devis?.find((x) => x.num === num)?.statut || 'brouillon'); save(); printDoc(d, r); });
      $('[data-mailto]', panel).addEventListener('click', (e) => {
        e.preventDefault();
        const body = `Bonjour ${first(d.nom)},\n\nVeuillez trouver ci-joint notre devis ${num} pour le convoyage ${d.depart} → ${d.arrivee} : ${D.eur(q.ht)} HT (${D.eur(q.ttc)} TTC), assurance tous risques incluse.\n\nPour valider, il vous suffit de répondre « Bon pour accord » à cet e-mail.\n\nBelle journée,\nCarla — AlbA Convoyages`;
        location.href = `mailto:${d.email}?subject=${encodeURIComponent(`Devis ${num} · Convoyage ${d.depart} → ${d.arrivee}`)}&body=${encodeURIComponent(body)}`;
      });
      $('[data-send-quote]', panel).addEventListener('click', () => {
        record('envoye');
        d.prix = q.ht; d.statut = 'devis';
        d.relanceAt = choix.relance ? Date.now() + 48 * 3600000 : null;
        d.notes.push({ t: Date.now(), txt: `Devis ${num} envoyé · ${euro(q.ht)} (PDF joint)${choix.relance ? ' · relance auto dans 48 h' : ''}`, type: 'mail' });
        save(); closeModal(); route();
        toast('Devis envoyé ✓', `${num} · ${euro(q.ht)} à ${d.email} (démo)`);
      });
    };
    openModal('', render);
  }

  // Automatisation : relance des devis restés sans réponse 48 h après l'envoi
  function autoRelances() {
    const due = db.demandes.filter((d) => d.statut === 'devis' && d.relanceAt && d.relanceAt <= Date.now());
    due.forEach((d) => {
      d.relanceAt = null; d.statut = 'relance';
      d.notes.push({ t: Date.now(), txt: 'Relance automatique envoyée (devis sans réponse depuis 48 h)', type: 'mail' });
    });
    if (due.length) { save(); setTimeout(() => toast(`${due.length} relance${due.length > 1 ? 's' : ''} automatique${due.length > 1 ? 's' : ''} envoyée${due.length > 1 ? 's' : ''}`, due.map((d) => d.societe || d.nom).join(', '), () => { location.hash = `#/demandes/${due[0].id}`; }), 900); }
  }

  /* ---------- Convoyeurs ---------- */
  function viewConvoyeurs(sel) {
    return `<div class="list">${[...db.convoyeurs].sort((a, b) => b.recu - a.recu).map((c, i) => `
      <a class="item ${c.lu ? '' : 'is-unread'} ${sel === c.id ? 'is-selected' : ''}" href="#/convoyeurs/${c.id}" style="--i:${i}">
        <span class="item__avatar p-convoyeur">${initials(c.nom)}</span>
        <span class="item__body"><span class="item__name">${esc(c.nom)}</span><span class="item__route">${I('pin')} ${esc(c.ville)} · ${c.assurance && c.kbis ? 'Dossier complet' : 'Document manquant'}</span></span>
        <span class="item__side"><time>${timeAgo(c.recu)}</time><span class="pill s-${c.statut}">${S[c.statut]}</span></span>
      </a>`).join('')}</div>`;
  }
  function viewConvoyeur(c) {
    return `<article class="detail">
      <div class="detail__col">
        <div class="actions">
          <a class="action" href="tel:${c.tel.replace(/\s/g, '')}"><span class="action__ico">${I('phone')}</span>Appeler</a>
          <a class="action" href="https://wa.me/33${c.tel.replace(/\D/g, '').slice(1)}" target="_blank" rel="noopener"><span class="action__ico">${I('chat')}</span>WhatsApp</a>
          <button class="action action--primary" type="button" data-action="reply"><span class="action__ico">${I('mail')}</span>Répondre</button>
        </div>
        <section class="block"><p class="block__title">Documents</p><div class="docs">
          <div class="doc ${c.assurance ? '' : 'doc--missing'}">${I(c.assurance ? 'check-circle' : 'alert')}Attestation RC Circulation${c.assurance ? '' : ' · manquante'}</div>
          <div class="doc ${c.kbis ? '' : 'doc--missing'}">${I(c.kbis ? 'check-circle' : 'alert')}Extrait KBIS${c.kbis ? '' : ' · manquant'}</div></div></section>
      </div>
      <div class="detail__col">
        <section class="block"><p class="block__title">Contact</p><dl class="rows"><div><dt>Ville</dt><dd>${esc(c.ville)}</dd></div><div><dt>Téléphone</dt><dd>${esc(c.tel)}</dd></div><div><dt>E-mail</dt><dd>${esc(c.email)}</dd></div></dl></section>
        <section class="block"><p class="block__title">Suivi</p>${feed(c.notes)}${noteForm()}</section>
      </div>
    </article>`;
  }

  /* ---------- Stats ---------- */
  function viewStats() {
    const ds = db.demandes;
    const envoyes = ds.filter((d) => d.prix);
    const gagnes = ds.filter((d) => d.statut === 'gagne');
    const ca = gagnes.reduce((s, d) => s + (d.prix || 0), 0);
    const taux = envoyes.length ? Math.round((gagnes.length / envoyes.length) * 100) : 0;
    const rows = Object.entries(P).map(([k, p]) => [p.label, ds.filter((d) => d.profil === k).length]);
    const max = Math.max(1, ...rows.map((r) => r[1]));
    return `<div class="stats">
      <div class="stat-grid">
        <div class="stat" style="--i:0"><strong data-count="${ds.length}">0</strong><span>Demandes reçues</span></div>
        <div class="stat" style="--i:1"><strong data-count="${ds.filter((d) => d.profil !== 'particulier').length}">0</strong><span>Demandes pros</span></div>
        <div class="stat" style="--i:2"><strong data-count="${taux}" data-suffix=" %">0</strong><span>Devis acceptés</span></div>
        <div class="stat stat--accent" style="--i:3"><div class="grain"></div><strong data-count="${ca}" data-suffix=" €">0</strong><span>Chiffre signé (HT)</span></div>
      </div>
      <div class="charts">
        <section class="block"><p class="block__title">Demandes par type de client</p><div class="bars">${rows.map(([l, n], i) => `<div class="bar"><div class="bar__head"><span>${l}</span><b>${n}</b></div><div class="bar__track"><div class="bar__fill" style="width:${(n / max) * 100}%;--i:${i}"></div></div></div>`).join('')}</div></section>
        <section class="block"><p class="block__title">Pourquoi c'est utile</p><p style="font-size:14px">Ces chiffres montrent d'où viennent les demandes et combien deviennent des convoyages. Avec Google Ads, on voit tout de suite si les campagnes attirent bien des professionnels.</p></section>
      </div>
    </div>`;
  }

  /* ---------- Feuilles : devis, profil, e-mail ---------- */
  const modal = $('#modal');
  // Panneau adaptatif : glisse depuis la droite (desktop) ou depuis le bas (mobile)
  const closeModal = () => {
    if (modal.hidden || modal.classList.contains('is-closing')) return;
    modal.classList.add('is-closing');
    setTimeout(() => { modal.hidden = true; modal.innerHTML = ''; modal.classList.remove('is-closing'); }, reduce ? 0 : 280);
  };
  const openModal = (html, onReady) => {
    modal.classList.remove('is-closing');
    modal.innerHTML = `<div class="sheet-modal__panel" role="dialog" aria-modal="true"><span class="sheet-modal__grip"></span>${html}</div>`;
    modal.hidden = false;
    onReady?.($('.sheet-modal__panel', modal));
  };
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('[data-close]')) closeModal(); });

  const TPL = {
    infos: ['Infos manquantes', (d) => `Bonjour ${first(d.nom)},\n\nMerci pour votre demande. Pour vous envoyer un devis précis, pourriez-vous me préciser les adresses exactes et les créneaux d'accès ?\n\nBelle journée,\nCarla — AlbA Convoyages`],
    relance: ['Relance', (d) => `Bonjour ${first(d.nom)},\n\nJe reviens vers vous au sujet de notre devis. Avez-vous pu en prendre connaissance ? Je reste disponible pour en parler.\n\nBelle journée,\nCarla — AlbA Convoyages`],
  };
  function openReply(d, isConvoyeur) {
    const tpls = isConvoyeur ? { doc: ['Document manquant', (c) => `Bonjour ${first(c.nom)},\n\nMerci pour votre candidature ! Pour la finaliser, il nous manque votre attestation d'assurance circulation.\n\nÀ très vite,\nFabrice — AlbA Convoyages`] } : TPL;
    let cur = Object.keys(tpls)[0];
    const render = (panel) => {
      const [, body] = tpls[cur];
      panel.innerHTML = `<span class="sheet-modal__grip"></span>
        <div class="sheet-modal__head"><h2>Répondre à ${esc(first(d.nom))}</h2><button class="close" type="button" data-close aria-label="Fermer">${I('x')}</button></div>
        <div class="tpls">${Object.entries(tpls).map(([k, [l]]) => `<button type="button" data-tpl="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>
        ${cur === 'devis' ? `<label class="price"><span>Prix du convoyage (HT)</span><input type="number" inputmode="numeric" min="0" step="5" value="${d.prix || ''}" placeholder="0 €" data-price></label>` : ''}
        <label class="field"><span>Message à ${esc(d.email)}</span><textarea class="textarea" data-body>${esc(body(d, d.prix))}</textarea></label>
        <button class="btn btn--block" type="button" data-send><span>Envoyer</span><span class="btn__tile">${I('arrow-ur')}</span></button>`;
      $$('[data-tpl]', panel).forEach((b) => b.addEventListener('click', () => { cur = b.dataset.tpl; render(panel); }));
      const price = $('[data-price]', panel);
      price?.addEventListener('input', () => { $('[data-body]', panel).value = body(d, Number(price.value) || 0); });
      $('[data-send]', panel).addEventListener('click', () => {
        if (cur === 'devis' && !isConvoyeur) {
          const p = Number(price.value);
          if (!p) { price.focus(); price.style.borderColor = 'var(--danger)'; return; }
          d.prix = p; d.statut = 'devis'; d.notes.push({ t: Date.now(), txt: `Devis envoyé · ${euro(p)}`, type: 'mail' });
        } else d.notes.push({ t: Date.now(), txt: `E-mail envoyé · ${tpls[cur][0]}`, type: 'mail' });
        save(); closeModal(); route();
        toast(cur === 'devis' ? 'Devis envoyé ✓' : 'E-mail envoyé ✓', `À ${d.email} (démo)`);
      });
      (price || $('[data-body]', panel)).focus();
    };
    openModal('', render);
  }

  function openProfile() {
    openModal(`<div class="sheet-modal__head"><h2>Réglages</h2><button class="close" type="button" data-close aria-label="Fermer">${I('x')}</button></div>
      <div>
        <label class="setting"><span>E-mail à chaque nouvelle demande<small>administratif@albaconvoyages.fr</small></span><span class="toggle"><input type="checkbox" data-setting="mail" ${db.reglages.mail ? 'checked' : ''}><span></span></span></label>
        <label class="setting"><span>Notifications sur ce téléphone<small>Après installation sur l'écran d'accueil</small></span><span class="toggle"><input type="checkbox" data-setting="push" ${db.reglages.push ? 'checked' : ''}><span></span></span></label>
        <div class="setting"><span>Installer l'app<small>iPhone : Partager → « Sur l'écran d'accueil » · Android : menu → « Installer »</small></span></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn btn--simple btn--light" type="button" data-action="reset">Réinitialiser la démo</button><button class="btn btn--simple btn--light" type="button" data-action="logout">Se déconnecter</button></div>`, (panel) => {
      $$('[data-setting]', panel).forEach((i) => i.addEventListener('change', () => {
        db.reglages[i.dataset.setting] = i.checked; save();
        if (i.dataset.setting === 'push' && i.checked && 'Notification' in window) Notification.requestPermission();
      }));
    });
  }

  /* ---------- Simulation d'une nouvelle demande ---------- */
  const SIMS = [
    { profil: 'concession', societe: 'Garage Exemple Ouest', nom: 'Élodie Marchand', email: 'e.marchand@exemple.fr', tel: '02 99 88 77 66', depart: 'Caen', cpD: '14000', arrivee: 'Rouen', cpA: '76000', vehicule: 'Citadine', nb: 1, modele: 'Peugeot 208', immat: 'GT-118-RS', moteur: 'Électrique', message: 'Livraison client vendredi matin si possible.' },
    { profil: 'flotte', societe: 'Services Flotte Démo', nom: 'Antoine Robin', email: 'a.robin@exemple.fr', tel: '06 70 80 90 10', depart: 'Saint-Denis', cpD: '93200', arrivee: 'Strasbourg', cpA: '67000', vehicule: 'Utilitaire léger', nb: 2, modele: 'Citroën Jumpy', immat: '', moteur: 'Diesel', message: '' },
    { profil: 'particulier', nom: 'Léa Garnier', email: 'lea.garnier@exemple.fr', tel: '07 01 02 03 04', depart: 'Toulouse', cpD: '31000', arrivee: 'Montpellier', cpA: '34000', vehicule: 'Berline', nb: 1, modele: 'Volkswagen Golf', immat: 'FB-777-QA', moteur: 'Essence', message: "Véhicule acheté sur un site d'annonces." },
  ];
  let sim = 0;
  function simulate() {
    const s = { ...SIMS[sim++ % SIMS.length], id: `s${Date.now()}`, date: day(4), statut: 'nouveau', lu: false, recu: Date.now(), notes: [] };
    db.demandes.push(s); save();
    const [, v = 'demandes', openId] = (location.hash || '#/demandes').split('/');
    if (!openId) { if (v === 'demandes') filtre = 'traiter'; route(); }
    const body = `${P[s.profil].label} · ${s.depart} → ${s.arrivee}`;
    toast('Nouvelle demande de devis', body, () => { location.hash = `#/demandes/${s.id}`; });
    if (db.reglages.push && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then((r) => r.showNotification('Nouvelle demande de devis', { body, icon: 'assets/icon-192.png' })).catch(() => {});
    setTimeout(() => openModal(`<div class="sheet-modal__head"><h2>L'e-mail reçu</h2><button class="close" type="button" data-close aria-label="Fermer">${I('x')}</button></div>
      <div class="mail"><div class="mail__head"><span><strong>AlbA Demandes</strong> · à l'instant</span><span>🔔 Nouvelle demande · ${esc(P[s.profil].label)} · ${esc(s.depart)} → ${esc(s.arrivee)}</span></div>
      <div class="mail__body"><p><strong>${esc(s.societe || s.nom)}</strong>${s.societe ? ` · ${esc(s.nom)}` : ''}</p><p>${esc(s.depart)} → ${esc(s.arrivee)} · ${fmtDate(s.date)}<br>${esc(s.vehicule)}${s.nb > 1 ? ` × ${s.nb}` : ''}</p><p class="muted">${esc(s.tel)}</p>
      <a class="btn" href="#/demandes/${s.id}" data-close><span>Ouvrir la demande</span><span class="btn__tile">${I('arrow-ur')}</span></a></div></div>`), 1200);
  }

  /* ---------- Notifications in-app ---------- */
  function toast(title, body, onClick) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<img src="assets/icon-192.png" alt=""><div><strong>${esc(title)}</strong><span>${esc(body)}</span></div>`;
    const kill = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 350); };
    el.addEventListener('click', () => { onClick?.(); kill(); });
    $('.toasts').appendChild(el);
    setTimeout(kill, 4500);
  }

  /* ---------- Routage ---------- */
  // Desktop : liste au centre + panneau de détail à droite (comme un logiciel).
  // Mobile : la liste OU le détail, en plein écran.
  let lastView = '';
  const split = (view, head, list, detail, phead) => `
    <div class="split ${detail ? 'has-detail' : ''} ${lastView === view ? 'no-anim' : ''}">
      <section class="split__list"><div class="split__head">${head}</div>${list}</section>
      <section class="split__detail" aria-live="polite">${detail ? `${phead}${detail}` : `<div class="split__empty">${I(view === 'convoyeurs' ? 'users' : 'mail')}<p>Sélectionnez ${view === 'convoyeurs' ? 'une candidature' : 'une demande'} pour l'afficher ici.</p></div>`}</section>
    </div>`;
  const panelHead = (back, tags, title, sub) => `<header class="panel-head"><div><div class="panel-head__tags">${tags}</div><h2>${title}</h2><p>${sub}</p></div><a class="panel-head__close" href="${back}" aria-label="Fermer le panneau">${I('x')}</a></header>`;

  function route() {
    const [, view = 'demandes', id] = (location.hash || '#/demandes').split('/');
    $$('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === view));
    const hero = $('#top-hero');
    const main = $('#view');
    let heroHtml = heroHome();
    let html;
    if (view === 'convoyeurs') {
      const c = id && db.convoyeurs.find((x) => x.id === id);
      if (c && !c.lu) { c.lu = true; save(); }
      heroHtml = c ? `${heroBack('#/convoyeurs', 'Convoyeurs')}<div style="margin-top:14px">${heroTitle(esc(c.nom), 'Candidature convoyeur')}</div>` : heroTitle('Convoyeurs', `${db.convoyeurs.length} candidatures`);
      html = split('convoyeurs', `<h2>Convoyeurs<span class="ghost">${db.convoyeurs.length} candidatures</span></h2>`, viewConvoyeurs(c && c.id),
        c && viewConvoyeur(c), c && panelHead('#/convoyeurs', `<span class="pill s-${c.statut}">${S[c.statut]}</span>`, esc(c.nom), `Candidature reçue il y a ${timeAgo(c.recu).toLowerCase()}`));
    } else if (view === 'stats') {
      heroHtml = heroTitle('Statistiques', 'Ce mois-ci');
      html = `<div class="page"><h2 class="page__title">Statistiques<span class="ghost">Ce mois-ci</span></h2>${viewStats()}</div>`;
    } else {
      const d = id && db.demandes.find((x) => x.id === id);
      if (d && !d.lu) { d.lu = true; save(); }
      if (d) heroHtml = `${heroBack('#/demandes', 'Demandes')}<div style="margin-top:14px">${heroTitle(esc(d.societe || d.nom), `Reçue il y a ${timeAgo(d.recu).toLowerCase()}`)}</div>`;
      const n = aTraiter().length;
      html = split('demandes', `<h2>Bonjour Carla,<span class="ghost">${n ? `${n} demande${n > 1 ? 's' : ''} à traiter` : 'tout est à jour ✨'}</span></h2>`, viewDemandes(d && d.id),
        d && viewDemande(d), d && panelHead('#/demandes', `<span class="pill p-${d.profil}">${P[d.profil].label}</span><span class="pill s-${d.statut}">${S[d.statut]}</span>`, esc(d.societe || d.nom), `${d.societe ? `${esc(d.nom)} · ` : ''}reçue il y a ${timeAgo(d.recu).toLowerCase()}`));
    }
    lastView = view;
    hero.innerHTML = heroHtml;
    main.innerHTML = html;
    countUp(hero); countUp(main);
  }

  /* ---------- Événements ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action], [data-filter], [data-status], [data-log]');
    if (!t) return;
    const [, view, id] = (location.hash || '').split('/');
    const item = view === 'convoyeurs' ? db.convoyeurs.find((x) => x.id === id) : db.demandes.find((x) => x.id === id);
    if (t.dataset.filter) { filtre = t.dataset.filter; route(); return; }
    if (t.dataset.status && item) {
      item.statut = t.dataset.status;
      item.notes.push({ t: Date.now(), txt: `Statut : ${S[item.statut]}`, type: 'note' });
      save(); route();
      if (item.statut === 'gagne') toast('Bravo ! 🎉', `Convoyage ${item.depart} → ${item.arrivee} accepté`);
      return;
    }
    if (t.dataset.log && item) { item.notes.push({ t: Date.now(), txt: t.dataset.log === 'phone' ? 'Appel passé' : 'Message WhatsApp envoyé', type: t.dataset.log }); save(); setTimeout(route, 400); return; }
    switch (t.dataset.action) {
      case 'simulate': if (!$('#app').hidden) simulate(); else toast('Connectez-vous', "La simulation fonctionne une fois dans l'app."); break;
      case 'reply': if (item) openReply(item, view === 'convoyeurs'); break;
      case 'quote': if (item) openQuote(item); break;
      case 'pdf': { const q = item?.devis?.find((x) => x.num === t.dataset.num); if (q) printDoc(item, q); break; }
      case 'accept': {
        const q = item?.devis?.find((x) => x.num === t.dataset.num);
        if (!q) break;
        q.statut = 'accepte'; item.statut = 'gagne'; item.relanceAt = null;
        item.notes.push({ t: Date.now(), txt: `Devis ${q.num} accepté en ligne par le client ✍️`, type: 'note' });
        save(); route(); toast('Devis accepté 🎉', `${q.num} · ${euro(q.ht)} · ${item.societe || item.nom}`);
        break;
      }
      case 'profile': openProfile(); break;
      case 'reset': db = seed(); save(); closeModal(); route(); toast('Démo réinitialisée', 'Les données fictives sont revenues à zéro.'); break;
      case 'logout': closeModal(); try { sessionStorage.removeItem('alba-demo-auth'); } catch (err) {} showLogin(); break;
      default:
    }
  });
  document.addEventListener('input', (e) => {
    if (!e.target.matches('[data-search]')) return;
    q = e.target.value.trim().toLowerCase();
    $('.list').outerHTML = `<div class="list">${(() => { const l = db.demandes.filter(FILTRES[filtre][1]).filter((d) => !q || `${d.nom} ${d.societe || ''} ${d.depart} ${d.arrivee}`.toLowerCase().includes(q)).sort((a, b) => b.recu - a.recu); const selId = location.hash.split('/')[2] || ''; return l.length ? l.map((d, i) => itemDemande(d, i, selId)).join('') : `<div class="empty">${I('check-circle')}<p>Aucun résultat.</p></div>`; })()}</div>`;
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-note]');
    if (!f) return;
    e.preventDefault();
    const txt = f.note.value.trim();
    if (!txt) return;
    const [, view, id] = location.hash.split('/');
    const item = view === 'convoyeurs' ? db.convoyeurs.find((x) => x.id === id) : db.demandes.find((x) => x.id === id);
    if (item) { item.notes.push({ t: Date.now(), txt, type: 'note' }); save(); route(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  window.addEventListener('hashchange', () => {
    route();
    if (window.innerWidth < 1000) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else $('.split__detail')?.scrollTo(0, 0);
  });

  document.head.insertAdjacentHTML('beforeend', `<style>${D.CSS}</style>`);

  /* ---------- Connexion (simulée) ---------- */
  function showLogin() { $('#app').hidden = true; $('#login').hidden = false; }
  function showApp() { $('#login').hidden = true; $('#app').hidden = false; badges(); route(); autoRelances(); }
  $('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const label = $('#login-form .btn span');
    label.textContent = 'Lien envoyé, connexion…';
    setTimeout(() => { try { sessionStorage.setItem('alba-demo-auth', '1'); } catch (err) {} showApp(); toast('Bienvenue Carla 👋', 'Connexion réussie'); label.textContent = 'Recevoir mon lien de connexion'; }, 1000);
  });
  let authed = false;
  try { authed = sessionStorage.getItem('alba-demo-auth') === '1'; } catch (e) {}
  authed ? showApp() : showLogin();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

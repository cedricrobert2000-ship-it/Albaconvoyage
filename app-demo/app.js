/* ==========================================================================
   AlbA Demandes — démo (données fictives, enregistrées dans ce navigateur)
   En production : les demandes viendraient de Netlify Forms via une fonction
   serveur, avec connexion sécurisée par lien e-mail.
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const ICON = (id) => `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${id}"/></svg>`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'alba-demo-v1';

  /* ---------- Données fictives ---------- */
  const PROFILS = {
    flotte: { label: 'Gestionnaire de flotte', cls: 'flotte' },
    concession: { label: 'Concession / garage', cls: 'concession' },
    loueur: { label: 'Loueur / assureur', cls: 'loueur' },
    particulier: { label: 'Particulier', cls: 'particulier' },
  };
  const STATUTS = {
    nouveau: { label: 'Nouveau', cls: 'nouveau' },
    devis: { label: 'Devis envoyé', cls: 'devis' },
    relance: { label: 'À relancer', cls: 'relance' },
    gagne: { label: 'Accepté', cls: 'gagne' },
    perdu: { label: 'Perdu', cls: 'perdu' },
  };
  const ago = (min) => Date.now() - min * 60000;
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const seed = () => ({
    demandes: [
      { id: 'd1', profil: 'flotte', societe: 'Flotte Exemple Services (fictif)', nom: 'Julien Morel', email: 'j.morel@exemple.fr', tel: '06 11 22 33 44', depart: 'Nanterre (92000)', arrivee: 'Lille (59000)', date: day(3), vehicule: 'Berline', nb: 3, marque: 'Peugeot', modele: '508', immat: 'GH-412-KL', moteur: 'Hybride', message: '3 restitutions LLD, clés disponibles au parking du siège.', statut: 'nouveau', lu: false, recu: ago(12), notes: [] },
      { id: 'd2', profil: 'particulier', nom: 'Claire Dubois', email: 'claire.dubois@exemple.fr', tel: '07 55 66 77 88', depart: 'Bordeaux (33000)', arrivee: 'Rueil-Malmaison (92500)', date: day(6), vehicule: 'SUV / 4x4', nb: 1, marque: 'Toyota', modele: 'RAV4', immat: '', moteur: 'Hybride', message: 'Achat chez un particulier, vendeur disponible le samedi.', statut: 'nouveau', lu: false, recu: ago(48), notes: [] },
      { id: 'd3', profil: 'concession', societe: 'Garage Démo Automobiles (fictif)', nom: 'Nadia Benali', email: 'n.benali@exemple.fr', tel: '01 23 45 67 89', depart: 'Versailles (78000)', arrivee: 'Orléans (45000)', date: day(2), vehicule: 'Citadine', nb: 1, marque: 'Renault', modele: 'Clio', immat: 'FR-203-PL', moteur: 'Essence', message: 'Livraison client avec mise en main.', statut: 'devis', lu: true, recu: ago(60 * 5), prix: 285, notes: [{ t: ago(60 * 4), txt: 'Devis envoyé : 285 € HT', type: 'mail' }] },
      { id: 'd4', profil: 'loueur', societe: 'Loc Démo Mobilité (fictif)', nom: 'Thomas Girard', email: 't.girard@exemple.fr', tel: '06 98 76 54 32', depart: 'Lyon (69003)', arrivee: 'Grenoble (38000)', date: day(1), vehicule: 'Utilitaire léger (≤ 3,5 t)', nb: 1, marque: 'Renault', modele: 'Master', immat: 'EK-908-AB', moteur: 'Diesel', message: 'Véhicule de remplacement, urgent.', statut: 'relance', lu: true, recu: ago(60 * 26), prix: 340, notes: [{ t: ago(60 * 25), txt: 'Devis envoyé : 340 € HT', type: 'mail' }, { t: ago(60 * 2), txt: 'Pas de réponse, rappeler demain matin.', type: 'note' }] },
      { id: 'd5', profil: 'flotte', societe: 'Parc Pro Exemple (fictif)', nom: 'Sandrine Lefèvre', email: 's.lefevre@exemple.fr', tel: '06 44 55 66 77', depart: 'Rennes (35000)', arrivee: 'Nantes (44000)', date: day(-2), vehicule: 'Berline', nb: 5, marque: 'Skoda', modele: 'Octavia', immat: '', moteur: 'Diesel', message: 'Transfert inter-sites mensuel.', statut: 'gagne', lu: true, recu: ago(60 * 24 * 4), prix: 1150, notes: [{ t: ago(60 * 24 * 4), txt: 'Devis envoyé : 1 150 € HT', type: 'mail' }, { t: ago(60 * 24 * 3), txt: 'Devis accepté par téléphone.', type: 'phone' }] },
      { id: 'd6', profil: 'particulier', nom: 'Marc Petit', email: 'marc.petit@exemple.fr', tel: '06 12 98 34 76', depart: 'Marseille (13001)', arrivee: 'Paris (75015)', date: day(9), vehicule: 'Berline', nb: 1, marque: 'BMW', modele: 'Série 3', immat: 'DL-551-TR', moteur: 'Essence', message: '', statut: 'devis', lu: true, recu: ago(60 * 30), prix: 690, notes: [{ t: ago(60 * 29), txt: 'Devis envoyé : 690 € HT', type: 'mail' }] },
      { id: 'd7', profil: 'concession', societe: 'Auto Exemple Distribution (fictif)', nom: 'Hugo Fontaine', email: 'h.fontaine@exemple.fr', tel: '02 40 11 22 33', depart: 'Angers (49000)', arrivee: 'Tours (37000)', date: day(-5), vehicule: 'SUV / 4x4', nb: 2, marque: 'Kia', modele: 'Sportage', immat: '', moteur: 'Électrique', message: '', statut: 'perdu', lu: true, recu: ago(60 * 24 * 8), prix: 420, notes: [{ t: ago(60 * 24 * 6), txt: 'Client parti chez un concurrent (prix).', type: 'note' }] },
    ],
    convoyeurs: [
      { id: 'c1', nom: 'Karim Haddad', ville: 'Nanterre (92000)', tel: '06 21 43 65 87', email: 'k.haddad@exemple.fr', assurance: 'Oui', docs: { rc: true, kbis: true }, statut: 'nouveau', lu: false, recu: ago(90), notes: [] },
      { id: 'c2', nom: 'Laura Vincent', ville: 'Lyon (69007)', tel: '07 31 42 53 64', email: 'l.vincent@exemple.fr', assurance: 'Non, mais je souhaite souscrire', docs: { rc: false, kbis: true }, statut: 'relance', lu: true, recu: ago(60 * 24 * 2), notes: [{ t: ago(60 * 24), txt: 'Envoyé les infos sur l\'assurance circulation.', type: 'mail' }] },
    ],
    reglages: { mail: true, push: true },
  });
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { db = seed(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} updateBadges(); };

  const timeAgo = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "à l'instant";
    if (m < 60) return `il y a ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `il y a ${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? 'hier' : `il y a ${d} j`;
  };
  const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const euro = (n) => `${Number(n).toLocaleString('fr-FR')} € HT`;
  const firstName = (n) => n.split(' ')[0];

  /* ---------- Badges & navigation ---------- */
  function updateBadges() {
    const nd = db.demandes.filter((d) => !d.lu).length;
    const nc = db.convoyeurs.filter((d) => !d.lu).length;
    $$('[data-badge="demandes"]').forEach((b) => (b.textContent = nd || ''));
    $$('[data-badge="convoyeurs"]').forEach((b) => (b.textContent = nc || ''));
    document.title = `${nd ? `(${nd}) ` : ''}AlbA Demandes — démo`;
  }

  /* ---------- Vue : Demandes ---------- */
  let filtre = 'tous';
  let recherche = '';
  function viewDemandes(selectedId) {
    const list = db.demandes
      .filter((d) => filtre === 'tous' || (filtre === 'pros' ? d.profil !== 'particulier' : d.statut === filtre))
      .filter((d) => !recherche || `${d.nom} ${d.societe || ''} ${d.depart} ${d.arrivee}`.toLowerCase().includes(recherche))
      .sort((a, b) => b.recu - a.recu);
    const count = (f) => db.demandes.filter((d) => f === 'pros' ? d.profil !== 'particulier' : d.statut === f).length;
    const chips = [['tous', 'Toutes', db.demandes.length], ['nouveau', 'Nouvelles', count('nouveau')], ['relance', 'À relancer', count('relance')], ['devis', 'Devis envoyés', count('devis')], ['gagne', 'Acceptées', count('gagne')], ['pros', 'Pros', count('pros')]];
    const sel = selectedId && db.demandes.find((d) => d.id === selectedId);
    return `
      <div class="inbox ${sel ? 'has-detail' : ''}">
        <div class="inbox__list">
          <div class="inbox__head">
            <h2>Demandes de devis</h2>
            <label class="search">${ICON('compass')}<span class="sr-only">Rechercher</span><input class="input" type="search" placeholder="Nom, société, ville…" value="${esc(recherche)}" data-search></label>
            <div class="chips" role="toolbar" aria-label="Filtres">${chips.map(([k, l, n]) => `<button class="chip" type="button" data-filter="${k}" aria-pressed="${filtre === k}">${l}<span>${n}</span></button>`).join('')}</div>
          </div>
          ${list.length ? list.map((d) => `
            <a class="req ${d.lu ? '' : 'is-unread'} ${sel && sel.id === d.id ? 'is-selected' : ''}" href="#/demandes/${d.id}">
              <span class="req__top"><span class="tag tag--${PROFILS[d.profil].cls}">${PROFILS[d.profil].label}</span><time>${timeAgo(d.recu)}</time></span>
              <span class="req__name">${esc(d.societe ? `${d.societe.replace(' (fictif)', '')} · ${d.nom}` : d.nom)}</span>
              <span class="req__route">${esc(d.depart.replace(/ \(.*\)/, ''))} ${ICON('arrow-r')} ${esc(d.arrivee.replace(/ \(.*\)/, ''))} · ${fmtDate(d.date)}</span>
              <span class="req__meta"><span class="status status--${STATUTS[d.statut].cls}">${STATUTS[d.statut].label}</span><span class="tag tag--convoyeur">${esc(d.vehicule)}${d.nb > 1 ? ` × ${d.nb}` : ''}</span></span>
            </a>`).join('') : '<p class="empty">Aucune demande dans ce filtre.</p>'}
        </div>
        <div class="inbox__detail">${sel ? detailDemande(sel) : `<div class="detail__placeholder">${ICON('mail')}<p>Sélectionnez une demande pour l'afficher.</p></div>`}</div>
      </div>`;
  }

  function timeline(notes) {
    if (!notes.length) return '<p class="muted" style="font-size:14px">Aucune action pour le moment.</p>';
    const ic = { mail: 'mail', phone: 'phone', note: 'clipboard', whatsapp: 'chat' };
    return `<ul class="timeline">${[...notes].reverse().map((n) => `<li><span class="dot">${ICON(ic[n.type] || 'clipboard')}</span><span>${esc(n.txt)}<small>${timeAgo(n.t)} · Carla</small></span></li>`).join('')}</ul>`;
  }

  function detailDemande(d) {
    const p = PROFILS[d.profil];
    const wa = `https://wa.me/33${d.tel.replace(/\D/g, '').slice(1)}?text=${encodeURIComponent(`Bonjour ${firstName(d.nom)}, c'est Carla d'AlbA Convoyages au sujet de votre convoyage ${d.depart.replace(/ \(.*\)/, '')} → ${d.arrivee.replace(/ \(.*\)/, '')}.`)}`;
    return `
      <article class="detail">
        <a class="detail__back" href="#/demandes">${ICON('arrow-l')}Toutes les demandes</a>
        <header class="detail__head">
          <div class="row"><span class="tag tag--${p.cls}">${p.label}</span><span class="status status--${STATUTS[d.statut].cls}">${STATUTS[d.statut].label}</span><span class="muted" style="font-size:13px">Reçue ${timeAgo(d.recu)}</span></div>
          <h2>${esc(d.nom)}</h2>
          ${d.societe ? `<p class="muted">${esc(d.societe)}</p>` : ''}
        </header>
        <div class="actions">
          <a class="action" href="tel:${d.tel.replace(/\s/g, '')}" data-log="phone">${ICON('phone')}Appeler</a>
          <a class="action" href="${wa}" target="_blank" rel="noopener" data-log="whatsapp">${ICON('chat')}WhatsApp</a>
          <button class="action" type="button" data-action="reply">${ICON('mail')}Envoyer un devis</button>
        </div>
        <div class="grid-2">
          <section class="card"><h3>Trajet</h3>
            <div class="route"><span class="route__dot"></span><strong>${esc(d.depart)}</strong><span class="route__line"></span><span></span><span class="route__dot route__dot--end"></span><strong>${esc(d.arrivee)}</strong></div>
            <p class="muted" style="font-size:14px">${ICON('calendar').replace('class="icon"', 'class="icon" style="display:inline;vertical-align:-3px;margin-right:6px"')}Souhaité le ${fmtDate(d.date)}</p>
          </section>
          <section class="card"><h3>Véhicule</h3>
            <dl class="kv"><div><dt>Type</dt><dd>${esc(d.vehicule)}</dd></div><div><dt>Nombre</dt><dd>${d.nb}</dd></div><div><dt>Modèle</dt><dd>${esc([d.marque, d.modele].filter(Boolean).join(' ') || '—')}</dd></div><div><dt>Immatriculation</dt><dd>${esc(d.immat || '—')}</dd></div><div><dt>Motorisation</dt><dd>${esc(d.moteur || '—')}</dd></div>${d.prix ? `<div><dt>Devis</dt><dd>${euro(d.prix)}</dd></div>` : ''}</dl>
          </section>
        </div>
        ${d.message ? `<section class="card"><h3>Message du client</h3><p>${esc(d.message)}</p></section>` : ''}
        <section class="card"><h3>Contact</h3><dl class="kv"><div><dt>E-mail</dt><dd>${esc(d.email)}</dd></div><div><dt>Téléphone</dt><dd>${esc(d.tel)}</dd></div></dl></section>
        <section class="card"><h3>Statut</h3>
          <div class="status-select">${Object.entries(STATUTS).map(([k, s]) => `<button type="button" data-status="${k}" aria-pressed="${d.statut === k}">${s.label}</button>`).join('')}</div>
        </section>
        <section class="card"><h3>Suivi</h3>
          ${timeline(d.notes)}
          <form class="note-form" data-note><input class="input" name="note" placeholder="Ajouter une note (ex. rappeler jeudi)…" autocomplete="off"><button class="btn btn--navy btn--sm" type="submit">Ajouter</button></form>
        </section>
      </article>`;
  }

  /* ---------- Vue : Convoyeurs ---------- */
  function viewConvoyeurs(selectedId) {
    const sel = selectedId && db.convoyeurs.find((c) => c.id === selectedId);
    return `
      <div class="inbox ${sel ? 'has-detail' : ''}">
        <div class="inbox__list">
          <div class="inbox__head"><h2>Candidatures convoyeurs</h2></div>
          ${db.convoyeurs.sort((a, b) => b.recu - a.recu).map((c) => `
            <a class="req ${c.lu ? '' : 'is-unread'} ${sel && sel.id === c.id ? 'is-selected' : ''}" href="#/convoyeurs/${c.id}">
              <span class="req__top"><span class="tag tag--convoyeur">Candidature</span><time>${timeAgo(c.recu)}</time></span>
              <span class="req__name">${esc(c.nom)}</span>
              <span class="req__route">${ICON('pin')} ${esc(c.ville)}</span>
              <span class="req__meta"><span class="status status--${STATUTS[c.statut].cls}">${STATUTS[c.statut].label}</span>${c.docs.rc && c.docs.kbis ? '<span class="tag tag--concession">Dossier complet</span>' : '<span class="tag tag--loueur">Document manquant</span>'}</span>
            </a>`).join('')}
        </div>
        <div class="inbox__detail">${sel ? `
          <article class="detail">
            <a class="detail__back" href="#/convoyeurs">${ICON('arrow-l')}Toutes les candidatures</a>
            <header class="detail__head"><div class="row"><span class="tag tag--convoyeur">Candidature convoyeur</span><span class="status status--${STATUTS[sel.statut].cls}">${STATUTS[sel.statut].label}</span></div><h2>${esc(sel.nom)}</h2><p class="muted">${esc(sel.ville)}</p></header>
            <div class="actions"><a class="action" href="tel:${sel.tel.replace(/\s/g, '')}">${ICON('phone')}Appeler</a><a class="action" href="https://wa.me/33${sel.tel.replace(/\D/g, '').slice(1)}" target="_blank" rel="noopener">${ICON('chat')}WhatsApp</a><button class="action" type="button" data-action="reply">${ICON('mail')}Répondre</button></div>
            <section class="card"><h3>Conditions</h3><dl class="kv"><div><dt>Âge et permis B</dt><dd>Conformes</dd></div><div><dt>Statut indépendant</dt><dd>Oui · 20+ livraisons</dd></div><div><dt>Assurance circulation</dt><dd>${esc(sel.assurance)}</dd></div><div><dt>Contact</dt><dd>${esc(sel.email)}</dd></div></dl></section>
            <section class="card"><h3>Documents</h3><div class="docs"><span class="doc ${sel.docs.rc ? '' : 'doc--missing'}">${ICON('file')}Attestation RC Circulation${sel.docs.rc ? '' : ' · manquante'}</span><span class="doc ${sel.docs.kbis ? '' : 'doc--missing'}">${ICON('file')}KBIS${sel.docs.kbis ? '' : ' · manquant'}</span></div></section>
            <section class="card"><h3>Suivi</h3>${timeline(sel.notes)}<form class="note-form" data-note><input class="input" name="note" placeholder="Ajouter une note…" autocomplete="off"><button class="btn btn--navy btn--sm" type="submit">Ajouter</button></form></section>
          </article>` : `<div class="detail__placeholder">${ICON('users')}<p>Sélectionnez une candidature.</p></div>`}</div>
      </div>`;
  }

  /* ---------- Vue : Statistiques ---------- */
  function viewStats() {
    const ds = db.demandes;
    const envoyes = ds.filter((d) => d.prix);
    const gagnes = ds.filter((d) => d.statut === 'gagne');
    const ca = gagnes.reduce((s, d) => s + (d.prix || 0), 0);
    const taux = envoyes.length ? Math.round((gagnes.length / envoyes.length) * 100) : 0;
    const parProfil = Object.entries(PROFILS).map(([k, p]) => [p.label, ds.filter((d) => d.profil === k).length]);
    const max = Math.max(1, ...parProfil.map((x) => x[1]));
    const parStatut = Object.entries(STATUTS).map(([k, s]) => [s.label, ds.filter((d) => d.statut === k).length]);
    const maxS = Math.max(1, ...parStatut.map((x) => x[1]));
    const bars = (rows, m) => `<div class="bars">${rows.map(([l, n]) => `<div class="bar"><span>${l}</span><span class="bar__track"><span class="bar__fill" style="width:${(n / m) * 100}%"></span></span><b>${n}</b></div>`).join('')}</div>`;
    return `
      <section class="stats">
        <h2>Statistiques du mois</h2>
        <div class="kpis">
          <div class="kpi"><strong>${ds.length}</strong><span>Demandes reçues</span></div>
          <div class="kpi"><strong>${ds.filter((d) => d.profil !== 'particulier').length}</strong><span>Demandes pros</span></div>
          <div class="kpi"><strong>${taux} %</strong><span>Devis acceptés</span></div>
          <div class="kpi"><strong>${ca.toLocaleString('fr-FR')} €</strong><span>CA signé (HT)</span></div>
        </div>
        <div class="grid-2">
          <section class="card"><h3>Demandes par type de client</h3>${bars(parProfil, max)}<p class="muted" style="font-size:13px">Mesure directe de l'efficacité des campagnes Google Ads auprès des pros.</p></section>
          <section class="card"><h3>Où en sont les demandes</h3>${bars(parStatut, maxS)}</section>
        </div>
      </section>`;
  }

  /* ---------- Vue : Réglages ---------- */
  function viewReglages() {
    return `
      <section class="settings">
        <h2 style="font-size:26px">Réglages</h2>
        <section class="card"><h3>Notifications</h3>
          <label class="switch"><span>E-mail à chaque nouvelle demande<br><small class="muted">administratif@albaconvoyages.fr</small></span><input type="checkbox" data-setting="mail" ${db.reglages.mail ? 'checked' : ''}></label>
          <label class="switch"><span>Notification sur ce téléphone<br><small class="muted">Nécessite d'installer l'app sur l'écran d'accueil (iPhone)</small></span><input type="checkbox" data-setting="push" ${db.reglages.push ? 'checked' : ''}></label>
        </section>
        <section class="card"><h3>Installer l'app sur le téléphone</h3>
          <p style="font-size:14px"><strong>iPhone :</strong> ouvrir dans Safari → bouton Partager → « Sur l'écran d'accueil ».<br><strong>Android :</strong> menu ⋮ de Chrome → « Installer l'application ».</p>
        </section>
        <section class="card"><h3>Équipe</h3>
          <div class="switch"><span style="display:flex;align-items:center;gap:10px"><img src="assets/carla-avatar.webp" width="32" height="32" alt="" style="border-radius:50%">Carla · Coordination</span><span class="status status--gagne">Connectée</span></div>
          <div class="switch"><span style="display:flex;align-items:center;gap:10px"><img src="assets/fabrice-avatar.webp" width="32" height="32" alt="" style="border-radius:50%">Fabrice · Convoyeurs & clients</span><span class="status">Accès actif</span></div>
        </section>
        <button class="btn btn--ghost" type="button" data-action="logout">Se déconnecter</button>
      </section>`;
  }

  /* ---------- Modale de réponse (modèles) ---------- */
  const TEMPLATES = {
    devis: { label: 'Devis', objet: (d) => `Votre devis de convoyage ${short(d.depart)} → ${short(d.arrivee)}`, corps: (d, prix) => `Bonjour ${firstName(d.nom)},\n\nMerci pour votre demande. Voici notre proposition pour le convoyage de votre ${d.vehicule.toLowerCase()}${d.nb > 1 ? ` (× ${d.nb})` : ''} de ${short(d.depart)} à ${short(d.arrivee)}, le ${fmtDate(d.date)} :\n\n• Tarif : ${prix ? euro(prix) : '… € HT'}, assurance tous risques incluse\n• État des lieux photo au départ et à l'arrivée\n• Suivi GPS en temps réel\n\nPour valider, répondez simplement à cet e-mail.\n\nBelle journée,\nCarla — AlbA Convoyages\n07 89 62 17 61` },
    infos: { label: 'Infos manquantes', objet: (d) => `Votre demande de convoyage ${short(d.depart)} → ${short(d.arrivee)}`, corps: (d) => `Bonjour ${firstName(d.nom)},\n\nMerci pour votre demande. Pour vous envoyer un devis précis, pourriez-vous me préciser :\n• l'adresse exacte d'enlèvement et de livraison\n• les créneaux d'accès sur place\n\nBelle journée,\nCarla — AlbA Convoyages` },
    date: { label: 'Autre date', objet: (d) => `Date de votre convoyage ${short(d.depart)} → ${short(d.arrivee)}`, corps: (d) => `Bonjour ${firstName(d.nom)},\n\nNous ne pouvons malheureusement pas assurer le convoyage le ${fmtDate(d.date)}. Pouvons-nous vous proposer le ${fmtDate(day(1).slice(0, 10) > d.date ? day(2) : d.date)} ?\n\nBelle journée,\nCarla — AlbA Convoyages` },
    relance: { label: 'Relance', objet: (d) => `Votre devis de convoyage ${short(d.depart)} → ${short(d.arrivee)}`, corps: (d) => `Bonjour ${firstName(d.nom)},\n\nJe me permets de revenir vers vous au sujet du devis envoyé. Avez-vous pu en prendre connaissance ? Je reste disponible pour en parler.\n\nBelle journée,\nCarla — AlbA Convoyages` },
  };
  const short = (v) => (v || '').replace(/ \(.*\)/, '');

  function openReply(d, isConvoyeur) {
    const modal = $('#modal');
    const tpls = isConvoyeur ? { relance: { label: 'Document manquant', objet: () => 'Votre candidature AlbA Convoyages', corps: (c) => `Bonjour ${firstName(c.nom)},\n\nMerci pour votre candidature. Pour la finaliser, il nous manque votre attestation d'assurance circulation (RC Circulation).\n\nÀ très vite,\nFabrice — AlbA Convoyages` } } : TEMPLATES;
    let current = Object.keys(tpls)[0];
    const render = () => {
      const t = tpls[current];
      modal.innerHTML = `
        <div class="modal__sheet" role="dialog" aria-modal="true" aria-labelledby="reply-title">
          <div class="modal__head"><h2 id="reply-title">Répondre à ${esc(firstName(d.nom))}</h2><button class="modal__close" type="button" data-close aria-label="Fermer">${ICON('x')}</button></div>
          <div class="tpl-list">${Object.entries(tpls).map(([k, v]) => `<button class="chip" type="button" data-tpl="${k}" aria-pressed="${k === current}">${v.label}</button>`).join('')}</div>
          ${current === 'devis' ? `<label class="price field"><span>Prix HT</span><input class="input" type="number" min="0" step="5" value="${d.prix || ''}" placeholder="Ex. 290" data-price> €</label>` : ''}
          <label class="field"><span>À</span><input class="input" value="${esc(d.email)}" readonly></label>
          <label class="field"><span>Objet</span><input class="input" value="${esc(t.objet(d))}" data-objet></label>
          <label class="field"><span>Message</span><textarea class="textarea" data-corps rows="10">${esc(t.corps(d, d.prix))}</textarea></label>
          <button class="btn btn--block" type="button" data-send>${ICON('mail')}Envoyer depuis administratif@albaconvoyages.fr</button>
        </div>`;
      const price = $('[data-price]', modal);
      price?.addEventListener('input', () => { $('[data-corps]', modal).value = t.corps(d, Number(price.value) || 0); });
      $('[data-send]', modal).addEventListener('click', () => {
        const p = Number(price?.value) || d.prix;
        if (current === 'devis' && !isConvoyeur) {
          if (!p) { price.focus(); toast('Indiquez le prix HT', 'Le devis a besoin d\'un montant.'); return; }
          d.prix = p; d.statut = 'devis';
          d.notes.push({ t: Date.now(), txt: `Devis envoyé : ${euro(p)}`, type: 'mail' });
        } else d.notes.push({ t: Date.now(), txt: `E-mail envoyé : ${tpls[current].label}`, type: 'mail' });
        save(); close(); route();
        toast('E-mail envoyé (démo)', `À ${d.email}`);
      });
    };
    const close = () => { modal.hidden = true; modal.innerHTML = ''; };
    modal.onclick = (e) => {
      if (e.target === modal || e.target.closest('[data-close]')) close();
      const tpl = e.target.closest('[data-tpl]');
      if (tpl) { current = tpl.dataset.tpl; render(); }
    };
    render();
    modal.hidden = false;
    $('[data-objet]', modal).focus();
  }

  /* ---------- Simulation d'une nouvelle demande ---------- */
  const SIMS = [
    { profil: 'concession', societe: 'Garage Exemple Ouest (fictif)', nom: 'Élodie Marchand', email: 'e.marchand@exemple.fr', tel: '02 99 88 77 66', depart: 'Caen (14000)', arrivee: 'Rouen (76000)', vehicule: 'Citadine', nb: 1, marque: 'Peugeot', modele: '208', immat: 'GT-118-RS', moteur: 'Électrique', message: 'Livraison client vendredi matin si possible.' },
    { profil: 'flotte', societe: 'Services Flotte Démo (fictif)', nom: 'Antoine Robin', email: 'a.robin@exemple.fr', tel: '06 70 80 90 10', depart: 'Saint-Denis (93200)', arrivee: 'Strasbourg (67000)', vehicule: 'Utilitaire léger (≤ 3,5 t)', nb: 2, marque: 'Citroën', modele: 'Jumpy', immat: '', moteur: 'Diesel', message: '' },
    { profil: 'particulier', nom: 'Léa Garnier', email: 'lea.garnier@exemple.fr', tel: '07 01 02 03 04', depart: 'Toulouse (31000)', arrivee: 'Montpellier (34000)', vehicule: 'Berline', nb: 1, marque: 'Volkswagen', modele: 'Golf', immat: 'FB-777-QA', moteur: 'Essence', message: 'Véhicule acheté sur un site d\'annonces.' },
  ];
  let simIdx = 0;
  function simulate() {
    const s = { ...SIMS[simIdx++ % SIMS.length], id: `s${Date.now()}`, date: day(4), statut: 'nouveau', lu: false, recu: Date.now(), notes: [] };
    db.demandes.push(s);
    save();
    if (location.hash.startsWith('#/demandes')) route();
    const title = 'Nouvelle demande de devis';
    const body = `${PROFILS[s.profil].label} · ${short(s.depart)} → ${short(s.arrivee)}`;
    toast(title, body, () => { location.hash = `#/demandes/${s.id}`; });
    if (db.reglages.push && 'Notification' in window && Notification.permission === 'granted') {
      navigator.serviceWorker?.ready.then((reg) => reg.showNotification(title, { body, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png' })).catch(() => {});
    }
    setTimeout(() => showMail(s), 900);
  }
  function showMail(s) {
    const modal = $('#modal');
    modal.innerHTML = `
      <div class="modal__sheet" role="dialog" aria-modal="true" aria-labelledby="mail-title">
        <div class="modal__head"><h2 id="mail-title">E-mail reçu par Carla</h2><button class="modal__close" type="button" data-close aria-label="Fermer">${ICON('x')}</button></div>
        <div class="mail">
          <div class="mail__bar"><span><strong>De :</strong> AlbA Demandes &lt;notifications@albaconvoyages.fr&gt;</span><span><strong>Objet :</strong> 🔔 Nouvelle demande — ${esc(PROFILS[s.profil].label)} · ${esc(short(s.depart))} → ${esc(short(s.arrivee))}</span></div>
          <div class="mail__body">
            <p><strong>${esc(s.nom)}</strong>${s.societe ? ` · ${esc(s.societe)}` : ''}</p>
            <p>${esc(short(s.depart))} → ${esc(short(s.arrivee))} · ${fmtDate(s.date)}<br>${esc(s.vehicule)}${s.nb > 1 ? ` × ${s.nb}` : ''}</p>
            <p class="muted">${esc(s.tel)} · ${esc(s.email)}</p>
            <a class="btn btn--sm" href="#/demandes/${s.id}" data-close>Ouvrir dans l'app${ICON('arrow-ur')}</a>
          </div>
        </div>
        <p class="muted" style="font-size:13px">En production, cet e-mail arrive dans la boîte de Carla à chaque demande, en plus de la notification sur son téléphone.</p>
      </div>`;
    modal.onclick = (e) => { if (e.target === modal || e.target.closest('[data-close]')) { modal.hidden = true; modal.innerHTML = ''; } };
    modal.hidden = false;
  }

  /* ---------- Notifications in-app ---------- */
  function toast(title, body, onClick) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<img src="assets/icon-192.png" alt=""><div><strong>${esc(title)}</strong><span>${esc(body)}</span></div>`;
    el.addEventListener('click', () => { onClick?.(); el.remove(); });
    $('.toast-zone').appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  /* ---------- Routage ---------- */
  function route() {
    const [, view = 'demandes', id] = (location.hash || '#/demandes').split('/');
    const titles = { demandes: 'Demandes', convoyeurs: 'Convoyeurs', stats: 'Statistiques', reglages: 'Réglages' };
    $$('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === view));
    $('#view-title').textContent = titles[view] || 'Demandes';
    const main = $('#view');
    if (view === 'convoyeurs') {
      const c = id && db.convoyeurs.find((x) => x.id === id);
      if (c && !c.lu) { c.lu = true; save(); }
      main.innerHTML = viewConvoyeurs(id);
    } else if (view === 'stats') main.innerHTML = viewStats();
    else if (view === 'reglages') main.innerHTML = viewReglages();
    else {
      const d = id && db.demandes.find((x) => x.id === id);
      if (d && !d.lu) { d.lu = true; save(); }
      main.innerHTML = viewDemandes(id);
    }
    if (id && window.innerWidth < 1000) window.scrollTo(0, 0);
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
      item.notes.push({ t: Date.now(), txt: `Statut : ${STATUTS[item.statut].label}`, type: 'note' });
      save(); route(); return;
    }
    if (t.dataset.log && item) { item.notes.push({ t: Date.now(), txt: t.dataset.log === 'phone' ? 'Appel passé' : 'Message WhatsApp envoyé', type: t.dataset.log }); save(); setTimeout(route, 300); return; }
    switch (t.dataset.action) {
      case 'simulate': simulate(); break;
      case 'reply': if (item) openReply(item, view === 'convoyeurs'); break;
      case 'reset': db = seed(); save(); route(); toast('Démo réinitialisée', 'Les données fictives sont revenues à zéro.'); break;
      case 'logout': try { sessionStorage.removeItem('alba-demo-auth'); } catch (err) {} showLogin(); break;
      default:
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-search]')) {
      recherche = e.target.value.trim().toLowerCase();
      const pos = e.target.selectionStart;
      route();
      const input = $('[data-search]'); input.focus(); input.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-setting]');
    if (!s) return;
    db.reglages[s.dataset.setting] = s.checked;
    save();
    if (s.dataset.setting === 'push' && s.checked && 'Notification' in window) Notification.requestPermission();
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) { $('#modal').hidden = true; $('#modal').innerHTML = ''; } });

  /* ---------- Connexion (simulée) ---------- */
  function showLogin() { $('#app').hidden = true; $('#login').hidden = false; }
  function showApp() { $('#login').hidden = true; $('#app').hidden = false; updateBadges(); route(); }
  $('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = e.submitter || $('#login-form button');
    btn.disabled = true; btn.textContent = 'Lien envoyé, connexion…';
    setTimeout(() => { try { sessionStorage.setItem('alba-demo-auth', '1'); } catch (err) {} btn.disabled = false; showApp(); toast('Connectée', 'Bienvenue Carla 👋'); }, 900);
  });
  window.addEventListener('hashchange', route);
  let authed = false;
  try { authed = sessionStorage.getItem('alba-demo-auth') === '1'; } catch (e) {}
  authed ? showApp() : showLogin();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

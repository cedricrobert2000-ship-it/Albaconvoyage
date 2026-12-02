/* ==========================================================================
   AlbA Convoyages — Parcours Google Ads (demande.html)
   Une question par écran, sans défilement. Le profil vient de l'annonce
   (?profil=pro | ?profil=particulier) ; sinon c'est la première question.
   Les choix avancent seuls, les champs texte avec « Continuer » ou Entrée.
   ========================================================================== */
(() => {
  'use strict';
  const form = document.querySelector('form[data-funnel]');
  if (!form) return;
  const $ = (s, c = form) => c.querySelector(s);
  const $$ = (s, c = form) => Array.from(c.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = $$('.fstep');
  const bar = $('.funnel__progress');
  const count = $('.funnel__count');
  const back = $('[data-back]');
  const done = document.querySelector('.fdone');
  const track = (step, index) => { (window.dataLayer = window.dataLayer || []).push({ event: 'funnel_step', step, index }); };

  // Profil imposé par l'annonce
  const param = new URLSearchParams(location.search).get('profil');
  const preset = { pro: 'Professionnel', particulier: 'Particulier' }[param];
  if (preset) $(`[name="profil"][value="${preset}"]`).checked = true;
  const key = () => ({ Professionnel: 'pro', Particulier: 'particulier' }[$('[name="profil"]:checked')?.value]);

  // Écrans du parcours selon le profil
  const path = () => steps.filter((s) => {
    if (s.dataset.step === 'profil') return !preset;
    return !s.dataset.for || s.dataset.for === key();
  });
  let current = 0;

  const show = (i, dir = 1) => {
    const list = path();
    current = Math.max(0, Math.min(i, list.length - 1));
    steps.forEach((s) => s.classList.remove('is-active', 'is-back'));
    const step = list[current];
    step.classList.add('is-active');
    if (dir < 0) step.classList.add('is-back');
    // Progression : on compte au moins 6 écrans tant que le profil n'est pas choisi
    const total = key() ? list.length : Math.max(list.length, 6);
    const pct = Math.round(((current + 1) / (total + 1)) * 100);
    bar.style.setProperty('--p', `${pct}%`);
    bar.setAttribute('aria-valuenow', String(pct));
    count.textContent = `${current + 1} / ${total}`;
    back.hidden = current === 0;
    const input = $('input.input', step);
    if (input && matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
    track(step.dataset.step, current + 1);
  };

  // Validation de l'écran courant
  const valid = (step) => {
    let first = null;
    $$('.field, .checkbox-field', step).forEach((field) => {
      const inputs = $$('input[required], select[required]', field);
      if (!inputs.length) return;
      const ok = inputs.every((el) => {
        if (el.type === 'radio') return $$(`[name="${el.name}"]`).some((r) => r.checked);
        window.albaValidate?.(el);
        return el.checkValidity();
      });
      field.classList.toggle('is-invalid', !ok);
      if (!ok && !first) first = field;
    });
    const radios = $$('input[type="radio"][required]', step);
    if (radios.length && !radios.some((r) => $$(`[name="${r.name}"]`).some((x) => x.checked))) first = first || radios[0];
    if (first) { (first.matches?.('input') ? first : $('input', first))?.focus(); return false; }
    return true;
  };
  const next = () => { const step = path()[current]; if (valid(step)) show(current + 1); };

  // Choix : on avance automatiquement après un court retour visuel
  form.addEventListener('change', (e) => { e.target.closest('.field')?.classList.remove('is-invalid'); });
  // Un appui (doigt ou souris) sur un choix, même déjà sélectionné, passe à la question suivante.
  // On repère l'appui lui-même : Safari iOS transmet le clic du libellé au bouton radio sans
  // compteur de clic (detail = 0), on ne peut donc pas s'y fier. Au clavier, Entrée fait avancer.
  let pressed = 0;
  form.addEventListener('pointerdown', (e) => { if (e.target.closest('.fchoice')) pressed = Date.now(); });
  form.addEventListener('click', (e) => {
    if (e.target.matches('input[type="radio"]') && (e.detail > 0 || Date.now() - pressed < 1500)) { pressed = 0; setTimeout(next, reduce ? 0 : 260); }
    if (e.target.closest('[data-next]')) { e.preventDefault(); next(); }
    if (e.target.closest('[data-back]')) { e.preventDefault(); show(current - 1, -1); }
  });
  form.addEventListener('input', (e) => { const f = e.target.closest('.field'); if (f?.classList.contains('is-invalid')) f.classList.remove('is-invalid'); });

  // Entrée = question suivante ; envoi au dernier écran
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const list = path();
    if (current < list.length - 1) { next(); return; }
    if (!valid(list[current])) return;
    const submit = $('[type="submit"]', list[current]);
    submit.disabled = true;
    try {
      if (!(await window.albaSend(form))) return;
      const city = (v) => v.replace(/\s*\(.*\)\s*$/, '');
      const km = $('[name="distance_km"]')?.value;
      done.querySelector('[data-done-name]').textContent = ` ${($('[name="nom"]').value.trim().split(/\s+/)[0] || '')}`.trimEnd();
      done.querySelector('[data-done-recap]').textContent = [
        `${city($('[name="depart"]').value)} → ${city($('[name="arrivee"]').value)}`,
        km && `≈ ${Number(km).toLocaleString('fr-FR')} km`,
        $('[name="vehicule"]:checked')?.value, $('[name="delai"]:checked')?.value,
      ].filter(Boolean).join(' · ');
      const site = document.querySelector('.funnel')?.dataset.siteUrl;
      if (site) done.querySelector('[data-site-link]').href = site;
      form.hidden = true;
      done.hidden = false;
      done.focus();
      track('envoye', list.length + 1);
    } catch (err) {
      alert("L'envoi n'a pas pu aboutir. Appelez-nous au 07 89 62 17 61 ou écrivez à administratif@albaconvoyages.fr.");
    } finally {
      submit.disabled = false;
    }
  });

  show(0);
})();

# AlbA Convoyages — refonte du site

Nouveau site vitrine d'[albaconvoyages.fr](https://albaconvoyages.fr), avec une direction artistique inspirée de Sterling : bleu nuit, bleu électrique, fonds glacier et typographie serrée. Le site est **statique** (HTML, CSS et JS natifs, sans framework). Il est rapide, s'héberge n'importe où et est pensé d'abord pour le mobile.

## Pages

| Page | Fichier | Ancienne URL WordPress |
|---|---|---|
| Accueil | `index.html` | `/` |
| Professionnels | `services.html` | `/nos-services/` |
| Particuliers | `particuliers.html` | — |
| Devenir convoyeur | `devenir-convoyeur.html` | `/devenir-convoyeur/` |
| Qui sommes-nous | `a-propos.html` | — |
| FAQ clients & convoyeurs | `faq.html` | — |
| Devis & contact | `devis.html` | `/contact-devis-convoyage/` |
| Infos convoyage (blog) | `blog.html` | `/blog/` |
| Article : convoyage urgent | `convoyage-urgent-24-48h.html` | `/blog/livraison-vehicule-24-48-heures/` |
| Article : choisir son prestataire | `choisir-prestataire-convoyage.html` | `/blog/choisir-prestataire-convoyage-automobile/` |
| Mentions légales | `mentions-legales.html` | `/politique-de-confidentialite/` |

**Parcours utilisateur** : le widget de devis (`{{quickquote}}` / `{{quickquote:particulier}}` dans les pages) propose Entreprise / Particulier, départ, arrivée et type de véhicule, puis ouvre `devis.html` pré-rempli. Le formulaire de devis adapte ses champs au profil (société et besoin uniquement pour les entreprises).

Lors de la mise en ligne, prévoir des **redirections 301** des anciennes URL vers les nouvelles, pour conserver le référencement.

## Structure

```
_src/
  layout.html        gabarit commun : <head>, header, menu mobile, footer
  pages/*.html       contenu de chaque page (source à modifier)
assets/
  css/tokens.css     design tokens : couleurs, typo, espacements, rayons, ombres, animations
  css/main.css       composants (boutons, cartes, hero, FAQ, formulaires…)
  js/main.js         animations et interactions (aucune dépendance)
  img/               images optimisées (WebP) + sprite d'icônes icons.svg
build.py             génère les pages HTML finales à la racine
*.html               pages générées, prêtes à être hébergées
```

## Modifier le site

1. Modifier le contenu dans `_src/pages/…` ou le gabarit commun dans `_src/layout.html`.
2. Régénérer les pages :
   ```bash
   python3 build.py
   ```
3. (Le build ajoute automatiquement une version `?v=…` aux CSS/JS/icônes : après une mise en ligne, les navigateurs chargent tout de suite les nouveaux fichiers.)
4. Prévisualiser :
   ```bash
   python3 -m http.server 8080
   ```
   Puis ouvrir http://localhost:8080. Il faut passer par un serveur local : ouvert directement en `file://`, le site n'affiche pas les icônes.

Raccourcis utilisables dans les pages : `{{icon:phone}}`, `{{arrow}}` (tuile flèche des boutons), `{{stars}}`.

## Design system

La page **`design-system.html`** (non indexée, absente du menu) documente l'ensemble des tokens et des composants : couleurs, typographie, espacements, rayons, ombres, boutons, cartes, formulaires, icônes et animations. Elle sert de référence pour faire évoluer le site ou le reproduire dans Figma, Framer ou WordPress.

## Design tokens

Toute la charte se trouve dans `assets/css/tokens.css` : changer une valeur la met à jour sur tout le site.

- **Couleurs** : `--navy-900` (#0e285d, sections sombres), `--electric-500` (#005eff, actions), `--ice-100` (#edf7ff, fonds clairs). Le bleu du logo (`--alba-blue`, #0077c0) est conservé.
- **Typographies** : *Mona Sans* pour les titres, *Golos Text* pour le texte, auto-hébergées dans `assets/fonts/` (licence SIL OFL, aucun appel à Google : plus rapide et conforme RGPD).
- **Rythme** : `--section-y` (marge des sections), `--stack-head` (titre de section → contenu), `--stack-lg` (entre deux blocs), `--gap-grid` (entre cartes).
- **Fond animé des heros** : `--shader-c0` à `--shader-c5` (couleurs), `--shader-speed` (vitesse) ; texture statique `--texture-lines` / `--texture-opacity`. Le dégradé est rendu en WebGL basse résolution dans `assets/js/hero-shader.js` (démarré après le chargement, 30 images/s, pause hors écran, image fixe sans carte graphique ou si l'utilisateur réduit les animations).
- **Échelle typographique fluide** (`--fs-*`), **espacements** (`--space-*`), **rayons** (`--radius-*`), **ombres** et **durées d'animation**.

## Écran de chargement

Défini dans `_src/layout.html` (balisage et script inline) et `assets/css/main.css` (section 18). Il s'affiche **une seule fois par visite** (mémorisé dans `sessionStorage`), dure au minimum 0,9 s et au maximum 3,5 s, suit le chargement réel de la page, puis se retire avec un double rideau avant l'animation du hero. Il est désactivé si l'utilisateur a demandé de réduire les animations. Pour le revoir : ouvrir le site dans un nouvel onglet ou en navigation privée.

## Formulaires (devis et candidature)

**Formulaire de devis en 2 étapes** : 1) l'essentiel (Vous êtes : gestionnaire de flotte / concession-garage / loueur-assureur / particulier, société, contact, trajet, date) ; 2) le véhicule (seul le type est obligatoire). À l'envoi, un événement `generate_lead` avec le champ `profil` est poussé dans `window.dataLayer` pour mesurer les demandes par type de client dans Google Ads / GTM.

**Logos clients** : déposez les logos (.svg, .webp ou .png, nom du fichier = nom du client) dans `assets/img/clients/` puis lancez `python3 build.py` : un bandeau « Ils nous confient leurs véhicules » apparaît en haut de la page devis. Sans fichier, rien ne s'affiche. Pensez à obtenir l'accord des clients concernés.

**Champs intelligents** (`assets/js/forms.js`, activés par attributs) :
- `data-format="plaque"` : saisie mise en forme AB-123-CD (tirets ajoutés automatiquement) ; ancien format et n° de série acceptés.
- `data-format="date"` : refuse une date passée ou au-delà de 12 mois, avec message clair.
- `type="tel"` / `type="email"` : téléphone mis en forme (06 12 34 56 78), e-mail vérifié avec suggestion en cas de faute de frappe (gmial.com → gmail.com).
- `data-format="nom"` : majuscules automatiques (jean-pierre → Jean-Pierre).
- `data-autocomplete="commune|adresse|entreprise"` : suggestions via les API publiques gratuites de l'État (geo.api.gouv.fr, Base Adresse Nationale, annuaire des entreprises). Choisir une société remplit l'adresse de facturation et le SIRET.

Le hero de l'accueil contient un **mini-formulaire** (départ, arrivée, date) qui envoie vers `devis.html?depart=…&arrivee=…&date=…` : la page devis pré-remplit ces champs et ouvre directement l'étape 2 (véhicule).


Dans `assets/js/main.js`, renseigner `FORM_ENDPOINT` avec l'URL d'un service d'envoi (Formspree, Make, Zapier ou une API) pour recevoir les demandes directement, pièces jointes comprises.

Tant que ce champ est vide, l'envoi ouvre la messagerie du visiteur avec un e-mail pré-rempli adressé à `administratif@albaconvoyages.fr`. Dans ce mode, les fichiers (KBIS, RC Circulation) ne sont pas joints automatiquement.

## Performance & SEO

Scores Lighthouse mesurés (mobile / desktop) : **Performance 92–100, Accessibilité 100, Bonnes pratiques 100, SEO 100**.

- `build.py` regroupe et minifie le CSS (`assets/css/site.min.css`) et le JS en un seul fichier (`assets/js/site.min.js`, via terser si `npx` est disponible ; on modifie toujours les sources `hero-shader.js`, `forms.js`, `main.js`), versionne les fichiers (cache), ajoute les `srcset` responsives et génère `sitemap.xml` + `robots.txt`.
- Images en WebP avec variantes mobiles (`-700`), dimensions déclarées (pas de décalage de mise en page), chargement différé hors écran.
- Polices préchargées, fond animé démarré seulement après le chargement de la page.
- Balises title (≤ 60 caractères) et description (≤ 155) uniques, Open Graph avec images 1200×630, données structurées `LocalBusiness`, `FAQPage` et `BlogPosting`, page `404.html`.
- À la mise en ligne sur albaconvoyages.fr : soumettre `sitemap.xml` dans Google Search Console et mettre en place les redirections 301 des anciennes URL.

## Animations et accessibilité

- Titres révélés mot par mot, texte « statement » qui se colore au scroll, apparitions au scroll, compteurs animés, bandeaux défilants, parallaxe légère, header qui se floute et se masque au scroll.
- Respect de `prefers-reduced-motion` : les animations sont coupées si le système le demande.
- Navigation au clavier, lien d'évitement, `aria` sur le menu, la FAQ et les onglets, contrastes AA.
- Mobile : menu plein écran, barre d'action fixe (Appeler / Devis), cibles tactiles de 44 px minimum, carrousels en scroll-snap.
- Vidéos YouTube chargées uniquement au clic, en mode sans cookie (`youtube-nocookie`).
- SEO : balises meta et Open Graph, données structurées `LocalBusiness` et `FAQPage`.

## Démo de l'app équipe (`app-demo/`)

Maquette interactive de l'application de gestion des demandes (PWA installable sur téléphone), **avec des données fictives enregistrées dans le navigateur** : rien n'est envoyé. Dossier autonome, sans build : il peut être déposé tel quel sur Netlify (glisser-déposer) ou consulté via GitHub Pages à `/app-demo/`. Non indexé (noindex + robots.txt).

## Refonte épurée (décembre 2026)

- **Accueil** : le devis se remplit directement dans le hero (`#devis`), en 2 étapes : trajet (Professionnel / Particulier, villes, véhicule, date) puis coordonnées. Les CTA de l'accueil (header, barre mobile, footer) pointent vers ce formulaire (`"in_page_quote": true` dans les métadonnées).
- **Estimation du trajet** : la distance (vol d'oiseau × 1,25) s'affiche dès que les deux villes sont choisies ; elle est envoyée avec la demande (`distance_km`) et dans l'événement `generate_lead`.
- **Sans photo ni vidéo** : `{{art:icone}}` produit un bloc graphique (pictogramme + tracé GPS en pointillés) à la place des images ; l'équipe est représentée par ses initiales.

### App démo : devis automatisés (`app-demo/devis.js`)
- Bouton « Faire le devis » : tarif calculé automatiquement (distance × tarif au km selon le véhicule, minimum 98 € HT, remise volume dès 3 véhicules, urgence +20 % sous 48 h, options), tout reste modifiable.
- Devis numéroté (DEV-AAAA-NNNN) au format A4 avec TVA et zone « Bon pour accord » : aperçu en direct, téléchargement PDF (impression), envoi au client, ouverture dans la messagerie.
- Relance automatique des devis sans réponse sous 48 h, historique des devis sur la fiche, accord client en ligne (simulé dans la démo).
- La grille tarifaire `GRILLE` en haut de `devis.js` est un exemple à remplacer par les tarifs réels.

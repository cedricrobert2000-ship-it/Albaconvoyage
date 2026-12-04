#!/usr/bin/env python3
"""Génère les pages HTML du site à partir de _src/.

Usage :  python3 build.py

- _src/layout.html  : gabarit commun (head, header, menu mobile, footer)
- _src/pages/*.html : contenu de chaque page. La première ligne contient
  les métadonnées au format JSON dans un commentaire :
  <!--meta {"title": "...", "description": "...", "nav": "services"} -->

Les pages générées sont écrites à la racine du dépôt (prêtes à être
hébergées telles quelles). Aucune dépendance : Python 3 standard.
Le build produit aussi :
  - assets/css/site.min.css : tokens.css + main.css, minifiés en un seul fichier
  - srcset automatique quand une variante « -700 » / « -600 » d'une image existe
  - sitemap.xml et robots.txt (pages marquées "noindex" exclues)
Des raccourcis sont disponibles dans les pages :
  {{icon:nom}}  -> icône du sprite assets/img/icons.svg
  {{arrow}}     -> tuile flèche des boutons
  {{stars}}     -> 5 étoiles
"""
import datetime
import hashlib
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "_src"
NAVS = ["accueil", "pros", "particuliers", "convoyeur", "apropos", "faq", "blog", "devis"]
GROUPS = {"prestations": ["pros", "particuliers"], "apropos": ["apropos", "faq", "blog"]}
SITE = "https://albaconvoyages.fr"
CSS_SOURCES = ["assets/css/tokens.css", "assets/css/main.css"]
JS_SOURCES = ["assets/js/hero-shader.js", "assets/js/forms.js", "assets/js/main.js", "assets/js/funnel.js", "assets/js/cursor.js"]  # ordre de chargement


def icon(name: str) -> str:
    return f'<svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#{name}"/></svg>'


ARROW = f'<span class="btn__tile">{icon("arrow-ur")}{icon("arrow-ur")}</span>'
STARS = '<span class="stars" aria-label="5 étoiles sur 5">' + "".join(
    '<svg class="icon" aria-hidden="true"><use href="assets/img/icons.svg#star"/></svg>' for _ in range(5)
) + "</span>"


VEHICULES = ["Citadine", "Berline", "SUV / 4x4", "Monospace", "Utilitaire léger (≤ 3,5 t)"]


def quick_quote(profil: str = "entreprise") -> str:
    """Widget de devis (hero) : profil, trajet et type de véhicule -> devis.html pré-rempli."""
    def radio(value, label):
        checked = " checked" if value == profil else ""
        return f'<label><input type="radio" name="profil" value="{value}"{checked}><span>{label}</span></label>'
    options = "".join(f"<option>{v}</option>" for v in VEHICULES)
    return f'''<form class="quick-quote" action="devis.html" method="get" data-reveal="scale" style="--d:4" aria-labelledby="qq-title">
            <div class="quick-quote__head">
              <p id="qq-title" class="quick-quote__title">Votre devis en 30 minutes</p>
              <p class="quick-quote__sub">Gratuit · sans engagement · dès 98 € HT</p>
            </div>
            <div class="segmented" role="radiogroup" aria-label="Vous êtes">{radio("entreprise", "Entreprise")}{radio("particulier", "Particulier")}</div>
            <div class="quick-quote__route">
              <label class="qq-field"><span>Départ</span><input name="depart" required placeholder="Ex. Paris" data-autocomplete="commune"></label>
              <span class="quick-quote__arrow" aria-hidden="true">{{{{icon:arrow-r}}}}</span>
              <label class="qq-field"><span>Arrivée</span><input name="arrivee" required placeholder="Ex. Lyon" data-autocomplete="commune"></label>
            </div>
            <label class="qq-field"><span>Type de véhicule</span><select name="vehicule" required><option value="">Choisir…</option>{options}</select></label>
            <button class="btn btn--light btn--block" type="submit">Obtenir mon devis{{{{arrow}}}}</button>
            <p class="quick-quote__proof">{{{{stars}}}}<span>5/5 sur Google · avis vérifiés</span></p>
          </form>'''


def client_logos() -> str:
    """Bandeau de logos clients : déposez des fichiers .svg/.webp/.png dans
    assets/img/clients/ (nom du fichier = nom du client) et relancez le build.
    Sans fichier, rien n'est affiché."""
    files = sorted(p for p in (ROOT / "assets/img/clients").glob("*") if p.suffix in {".svg", ".webp", ".png"}) if (ROOT / "assets/img/clients").exists() else []
    if not files:
        return ""
    items = "".join(
        f'<li><img src="assets/img/clients/{f.name}" alt="{f.stem.replace("-", " ").title()}" loading="lazy" height="32"></li>' for f in files
    )
    return f'<div class="client-logos"><p class="client-logos__title">Ils nous confient leurs véhicules</p><ul>{items}</ul></div>'


ROUTES = [
    "M0 80 C 40 80, 60 30, 100 40 S 160 85, 200 20",
    "M0 30 C 50 30, 70 85, 120 70 S 170 20, 200 45",
    "M0 60 C 30 20, 80 20, 100 55 S 170 90, 200 60",
]


def art(name: str) -> str:
    """Bloc graphique qui remplace les photos : pictogramme sur fond dégradé + trajet GPS en pointillés."""
    route = ROUTES[sum(map(ord, name)) % len(ROUTES)]
    return (f'<span class="art" aria-hidden="true"><svg class="art__route" viewBox="0 0 200 100" preserveAspectRatio="none">'
            f'<path d="{route}"/></svg><span class="art__pict">{icon(name)}</span></span>')


def expand(html: str) -> str:
    html = re.sub(r"\{\{art:([\w-]+)\}\}", lambda m: art(m.group(1)), html)
    html = re.sub(r"\{\{quickquote(?::(\w+))?\}\}", lambda m: quick_quote(m.group(1) or "entreprise"), html)
    html = html.replace("{{arrow}}", ARROW).replace("{{stars}}", STARS)
    return re.sub(r"\{\{icon:([\w-]+)\}\}", lambda m: icon(m.group(1)), html)


def minify_css(css: str) -> str:
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)       # commentaires
    css = re.sub(r"\s+", " ", css)                          # espaces multiples
    css = re.sub(r"\s*([{};,>])\s*", r"\1", css)            # autour de la ponctuation
    css = re.sub(r":\s+", ":", css)
    return css.replace(";}", "}").strip()


def bundle_css() -> None:
    css = "\n".join((ROOT / f).read_text(encoding="utf-8") for f in CSS_SOURCES)
    (ROOT / "assets/css/site.min.css").write_text(minify_css(css), encoding="utf-8")


def bundle_js() -> None:
    """Un seul fichier JS minifié (terser via npx si disponible, sinon simple concaténation)."""
    js = ";\n".join((ROOT / f).read_text(encoding="utf-8").strip() for f in JS_SOURCES) + "\n"
    try:
        js = subprocess.run(["npx", "--yes", "terser@5.36.0", "--compress", "--mangle", "--ecma", "2020"],
                            input=js, capture_output=True, text=True, check=True, timeout=180, cwd=ROOT).stdout
    except (OSError, subprocess.SubprocessError):
        print("! terser indisponible : site.min.js non minifié")
    (ROOT / "assets/js/site.min.js").write_text(js, encoding="utf-8")


def responsive_images(html: str) -> str:
    """Ajoute srcset/sizes aux images qui ont une variante plus légère."""
    def repl(m: re.Match) -> str:
        tag, name = m.group(0), m.group(1)
        if "srcset=" in tag:
            return tag
        for w in (700, 600):
            if (ROOT / f"assets/img/{name}-{w}.webp").exists():
                full = re.search(r'width="(\d+)"', tag)
                fw = full.group(1) if full else "1400"
                extra = f' srcset="assets/img/{name}-{w}.webp {w}w, assets/img/{name}.webp {fw}w" sizes="(min-width: 1000px) 45vw, 92vw"'
                return tag.replace(f'src="assets/img/{name}.webp"', f'src="assets/img/{name}.webp"{extra}', 1)
        return tag
    return re.sub(r'<img[^>]*src="assets/img/([\w-]+)\.webp"[^>]*>', repl, html)


def write_seo_files(urls: list) -> None:
    today = datetime.date.today().isoformat()
    items = "".join(
        f"  <url><loc>{SITE}{u}</loc><lastmod>{today}</lastmod><priority>{'1.0' if u == '/' else '0.7'}</priority></url>\n"
        for u in urls
    )
    (ROOT / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{items}</urlset>\n',
        encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nDisallow: /design-system.html\nDisallow: /app-demo/\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")


def asset_version() -> str:
    """Empreinte des CSS/JS/icônes : change dès qu'un fichier change,
    ce qui force les navigateurs à recharger la nouvelle version (cache busting)."""
    h = hashlib.sha1()
    for f in sorted([*map(ROOT.joinpath, CSS_SOURCES + JS_SOURCES), *ROOT.glob("assets/css/theme-*.css"), ROOT / "assets/css/funnel.css", ROOT / "assets/css/game.css", ROOT / "assets/js/game.js", ROOT / "assets/img/icons.svg"]):
        h.update(f.read_bytes())
    return h.hexdigest()[:8]


def bust(html: str, version: str) -> str:
    return re.sub(r'((?:href|src)="assets/(?:css|js)/[\w.-]+\.(?:css|js))"', rf'\1?v={version}"', html) \
             .replace('assets/img/icons.svg#', f'assets/img/icons.svg?v={version}#')


def build() -> None:
    bundle_css()
    bundle_js()
    version = asset_version()
    urls = []
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    for page in sorted((SRC / "pages").glob("*.html")):
        raw = page.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--meta\s+(\{.*?\})\s*-->\s*", raw, re.S)
        if not m:
            raise SystemExit(f"Métadonnées manquantes dans {page.name}")
        meta = json.loads(m.group(1))
        body = raw[m.end():]
        # Page de test : reprend le contenu d'une autre page (ex. une variante de charte de l'accueil)
        if meta.get("copy_of"):
            other = (SRC / "pages" / meta["copy_of"]).read_text(encoding="utf-8")
            body = re.sub(r"\s*<!--meta\s+\{.*?\}\s*-->\s*", "", other, count=1, flags=re.S)
        content = expand(body)
        out = (SRC / meta["layout"]).read_text(encoding="utf-8") if meta.get("layout") else layout
        values = {
            "title": meta["title"],
            "description": meta["description"],
            "path": meta.get("path", "/" + ("" if page.stem == "index" else page.name)),
            "og_image": meta.get("og_image", "og-equipe.jpg"),
            "head_extra": meta.get("head_extra", ""),
            "cta_title": meta.get("cta_title", "Prêt à nous confier vos convoyages ?"),
            "cta_text": meta.get("cta_text", "Décrivez-nous votre besoin. Carla ou Fabrice vous répond en 30 minutes avec un devis adapté à votre activité."),
            "cta_btn": meta.get("cta_btn", "Demander un devis gratuit"),
            "cta_href": meta.get("cta_href", "devis.html"),
        }
        for nav in NAVS:
            values[f"nav_{nav}"] = ' aria-current="page"' if meta.get("nav") == nav else ""
        for group, members in GROUPS.items():
            values[f"cur_{group}"] = " is-current" if meta.get("nav") in members else ""
        for key, val in values.items():
            out = out.replace("{{" + key + "}}", val)
        out = out.replace("{{content}}", content.rstrip())
        if meta.get("html_class"):
            out = out.replace('<html lang="fr"', f'<html lang="fr" class="{meta["html_class"]}"', 1)
        # Pages de conversion (ex. devis) : on retire les liens de recrutement convoyeurs
        if meta.get("hide_recruit"):
            out = re.sub(r"<!--recrutement-->.*?<!--/recrutement-->", "", out, flags=re.S)
        out = out.replace("<!--recrutement-->", "").replace("<!--/recrutement-->", "")
        # Accueil : le devis se remplit dans la page, les CTA pointent vers le formulaire du hero
        anchor = meta.get("quote_anchor") or ("#devis" if meta.get("in_page_quote") else "")
        if anchor:
            out = out.replace('header-cta" href="devis.html"', f'header-cta" href="{anchor}"')
            out = out.replace('mobile-bar__quote" href="devis.html"', f'mobile-bar__quote" href="{anchor}"')
            out = out.replace('<a class="btn" href="devis.html">Demander un devis gratuit', f'<a class="btn" href="{anchor}">Demander un devis gratuit')
        out = out.replace("{{clientlogos}}", client_logos())
        out = expand(out)
        (ROOT / page.name).write_text(bust(responsive_images(out), version), encoding="utf-8")
        if "noindex" not in out:
            urls.append(values["path"])
        print(f"✓ {page.name}")
    write_seo_files(urls)
    print("✓ site.min.css, site.min.js, sitemap.xml, robots.txt")


if __name__ == "__main__":
    build()

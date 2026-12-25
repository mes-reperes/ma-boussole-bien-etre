"""Tests du site construit (.output/public) dans un navigateur, en taille téléphone.

Vérifie : pages sans erreur, politique de sécurité (CSP) présente et non enfreinte,
aucun appel extérieur, export PDF des questionnaires et de la fiche pensée,
mode intégré (Mon PCC) et fonctionnement hors connexion.

Usage : npx nuxt generate (avec NUXT_APP_BASE_URL=/ma-boussole-bien-etre/), puis python tests/e2e.py
"""
import functools
import http.server
import pathlib
import re
import tempfile
import threading

from playwright.sync_api import sync_playwright
from pypdf import PdfReader

PUBLIC = pathlib.Path(__file__).resolve().parent.parent / ".output" / "public"
PREFIX = "/ma-boussole-bien-etre"


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path[len(PREFIX):] if path.startswith(PREFIX) else "/introuvable")

    def end_headers(self):
        # Sans cache du navigateur : seul le service worker doit permettre l'usage hors connexion
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(PUBLIC)))
threading.Thread(target=server.serve_forever, daemon=True).start()
ORIGIN = f"http://localhost:{server.server_port}"
BASE = f"{ORIGIN}{PREFIX}/"

problems = []


def check(ok, label):
    print(("ok   " if ok else "ÉCHEC ") + label)
    if not ok:
        problems.append(label)


def watch(page):
    """Relève les erreurs, les blocages CSP et les appels extérieurs."""
    seen = []
    page.on("pageerror", lambda e: seen.append(f"erreur JS : {e}"))
    page.on("console", lambda m: seen.append(m.text) if "Content Security Policy" in m.text or "Content-Security-Policy" in m.text else None)
    page.on("request", lambda r: None if r.url.startswith((ORIGIN, "data:", "blob:")) else seen.append(f"appel extérieur : {r.url}"))
    return seen


def pdf_text(page, button):
    with page.expect_download(timeout=20000) as dl:
        button.click()
    path = pathlib.Path(tempfile.mkdtemp()) / "export.pdf"
    dl.value.save_as(path)
    return "\n".join(p.extract_text() for p in PdfReader(path).pages)


with sync_playwright() as p:
    browser = p.chromium.launch()
    phone = {"viewport": {"width": 390, "height": 780}, "locale": "fr-FR"}

    # 1. Toutes les pages
    ctx = browser.new_context(**phone, service_workers="block")
    page = ctx.new_page()
    seen = watch(page)
    pages = sorted(f.parent.relative_to(PUBLIC).as_posix() for f in PUBLIC.rglob("index.html") if ".xml" not in str(f.parent))
    check(len(pages) > 40, f"{len(pages)} pages construites")
    for rel in pages:
        url = BASE if rel == "." else f"{BASE}{rel}/"
        before = len(seen)
        status = page.goto(url, wait_until="networkidle").status
        csp = page.locator('meta[http-equiv="Content-Security-Policy"]').count()
        hydrated = page.evaluate("!!document.querySelector('#__nuxt')?.__vue_app__")
        ok = status == 200 and csp == 1 and hydrated and len(seen) == before
        if not ok:
            check(False, f"page {rel} (statut {status}, csp {csp}, active {hydrated}) {seen[before:]}")
    check(not problems, "toutes les pages : actives, avec CSP, sans erreur ni appel extérieur")

    # 2. La CSP bloque bien un script injecté et un envoi vers l'extérieur
    probe = ctx.new_page()
    probe.goto(BASE, wait_until="networkidle")
    ran = probe.evaluate("() => { const s = document.createElement('script'); s.textContent = 'window.__x = 1'; document.head.append(s); return window.__x === 1 }")
    check(not ran, "script injecté bloqué")
    sent = probe.evaluate("() => fetch('https://example.com/').then(() => true, () => false)")
    check(not sent, "envoi vers un autre site bloqué")
    probe.close()

    # 3. Export PDF d'un questionnaire
    page.goto(f"{BASE}self-tests/phq-9/", wait_until="networkidle")
    page.get_by_role("button", name="Commencer").click()
    for i in range(9):
        page.get_by_text(f"Question {i + 1} sur 9").wait_for()
        page.get_by_role("radio").nth(1).click()
    extra = page.locator("section .grid button")
    page.wait_for_timeout(600)
    if not page.get_by_text("Votre score").count():
        extra.first.click()
    check(page.get_by_text("3114").count() > 0, "PHQ-9 : message d'aide affiché (question 9)")
    page.locator("#report-name").fill("Essai Élodie")
    text = pdf_text(page, page.get_by_role("button", name="Télécharger en PDF"))
    check("PHQ-9" in text and "Essai" in text and "9" in text, "PHQ-9 : export PDF lisible")

    page.goto(f"{BASE}en/self-tests/", wait_until="networkidle")
    notice = page.get_by_role("alert").first.inner_text()
    check("Need help right now?" in notice and "3114" in notice, "message d'aide en anglais sur les pages anglaises")

    # 4. Export PDF de la fiche pensée, avec du HTML saisi : il doit rester du texte
    page.goto(f"{BASE}thought-record/", wait_until="networkidle")
    fields = {1: "#tr-situation", 3: "#tr-thought", 5: "#tr-for", 6: "#tr-alt"}
    for step in range(1, 7):
        if step in fields:
            page.locator(fields[step]).fill(f"Etape{step} <img src=x onerror=alert(1)>")
        page.get_by_role("button", name="Voir le bilan" if step == 6 else "Suivant").click()
    text = pdf_text(page, page.get_by_role("button", name="PDF"))
    check(all(f"Etape{s}" in text for s in fields), "fiche pensée : export PDF complet")
    check(not seen, f"exports : aucune erreur, aucun blocage {seen}")
    ctx.close()

    # 5. Mode intégré : page affichée dans un cadre du même site (Mon PCC)
    ctx = browser.new_context(**phone, service_workers="block")
    page = ctx.new_page()
    page.route(f"{ORIGIN}/cadre", lambda r: r.fulfill(content_type="text/html", body=f'<iframe src="{BASE}grounding/?integre=1"></iframe>'))
    page.goto(f"{ORIGIN}/cadre", wait_until="networkidle")
    check(page.frames[1].evaluate("document.documentElement.hasAttribute('data-integre')"), "mode intégré à Mon PCC")
    ctx.close()

    # 6. Hors connexion
    raw_keys = re.compile(r"\b(?!www\.)[a-z][A-Za-z]+\.[a-zA-Z]+\.[a-zA-Z0-9.]+\b")  # texte manquant : « grounding.exercise.title »
    exercises = ["breathing", "guided-breathing", "grounding", "thought-record", "self-compassion"]
    ctx = browser.new_context(**phone)
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    # Comme Mon PCC en anglais : seules les pages anglaises sont mises en mémoire
    page.evaluate(
        """async (urls) => { const c = await caches.open('mbb-pages-en');
        for (const u of urls) await c.put(u, await fetch(u)); }""",
        [f"{BASE}en/{e}/" for e in exercises],
    )
    page.close()
    ctx.set_offline(True)
    urls = ["", "self-tests/phq-9/", "grounding", "en/grounding", "grounding/?integre=1"]
    urls += [f"{e}/" for e in exercises] + [f"en/{e}/" for e in exercises]
    for url in urls:
        page = ctx.new_page()
        try:
            page.goto(BASE + url, timeout=10000)
            page.wait_for_timeout(1200)
            # On commence l'exercice : ses textes sont chargés à ce moment-là
            button = page.locator("main button:visible:enabled")
            if button.count():
                button.first.click()
                page.wait_for_timeout(400)
            missing = raw_keys.findall(page.inner_text("main"))
            check(not missing, f"hors connexion : /{url} {missing[:2] or ''}")
        except Exception as e:
            check(False, f"hors connexion : /{url} ne s'ouvre pas ({str(e)[:80]})")
        page.close()
    ctx.close()

    # Changement d'adresse : l'ancienne mène à la même page de la nouvelle, sauf dans Mon PCC (mode intégré)
    ctx = browser.new_context(**phone, service_workers="block")

    def public(route):
        path = route.request.url.split(".github.io", 1)[1].split("?")[0].split("#")[0]
        if route.request.url.startswith("https://mes-reperes."):
            return route.fulfill(body="nouvelle adresse", content_type="text/html")
        file = PUBLIC / path[len(PREFIX):].strip("/")
        file = file / "index.html" if file.is_dir() else file
        return route.fulfill(path=str(file)) if file.is_file() else route.fulfill(status=404, body="")

    ctx.route("https://*.github.io/**", public)
    page = ctx.new_page()
    page.goto(f"https://rodtrip2.github.io{PREFIX}/grounding/?a=1")
    page.wait_for_timeout(1500)
    check(page.url == f"https://mes-reperes.github.io{PREFIX}/grounding/?a=1", f"redirection vers la nouvelle adresse : {page.url}")
    page.goto(f"https://rodtrip2.github.io{PREFIX}/grounding/?integre=1")
    page.wait_for_timeout(1500)
    check(page.url.startswith("https://rodtrip2."), "pas de redirection en mode intégré")
    ctx.close()
    browser.close()

print(f"\n{len(problems)} échec(s)" if problems else "\nTout est bon.")
raise SystemExit(1 if problems else 0)

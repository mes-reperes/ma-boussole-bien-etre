"""Tests du site construit (.output/public) dans un navigateur, en taille téléphone.

Vérifie : pages sans erreur, politique de sécurité (CSP) présente et non enfreinte,
aucun appel extérieur, export PDF des questionnaires et de la fiche pensée,
mode intégré (Mon PCC), carnet de bord et fonctionnement hors connexion.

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

    # Nouvelle adresse : plus aucun lien vers l'ancienne dans les pages construites
    old = [f.relative_to(PUBLIC).as_posix() for f in PUBLIC.rglob("*.html") if "rodtrip2" in f.read_text(encoding="utf-8")]
    check(not old, f"aucun lien vers l'ancienne adresse {old[:3] or ''}")
    for rel, title in (("privacy/", "Version tablette"), ("en/privacy/", "Tablet version")):
        page.goto(BASE + rel, wait_until="networkidle")
        check(page.get_by_role("heading", name=title, exact=True).count() == 1, f"confidentialité : « {title} »")

    # Adresses données aux moteurs de recherche et aux aperçus de partage : le dossier n'y figure qu'une fois
    built = [f for f in PUBLIC.rglob("*") if f.suffix in (".html", ".xml")]
    twice = [f.relative_to(PUBLIC).as_posix() for f in built if PREFIX * 2 in f.read_text(encoding="utf-8")]
    check(not twice, f"aucune adresse avec le dossier en double {twice[:3] or ''}")
    locs = re.findall(r"<loc>([^<]+)", (PUBLIC / "__sitemap__/fr.xml").read_text(encoding="utf-8"))
    check(any(u.rstrip("/").endswith(PREFIX) for u in locs) and len(locs) > 20, f"plan du site : accueil et pages ({len(locs)})")
    canon = re.search(r'rel="canonical" href="([^"]+)"', (PUBLIC / "grounding/index.html").read_text(encoding="utf-8"))
    check(canon and canon[1].rstrip("/").endswith(f".github.io{PREFIX}/grounding"), f"adresse de référence : {canon and canon[1]}")
    image = re.search(r'property="og:image" content="([^"]+)"', (PUBLIC / "index.html").read_text(encoding="utf-8"))
    check(image and image[1].endswith(f".github.io{PREFIX}/og.png") and (PUBLIC / "og.png").is_file(), "image d'aperçu")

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

    # Carnet de bord : rien avant accord, fiche reprise, historique, note, code, Mon PCC, export et import
    for lang, w in (
        ("", dict(start="Commencer mon carnet", add="Ajouter à mon carnet", edit="Modifier", save="Enregistrer", next="Suivant", aside="Mettre de côté dans mon carnet", keep="Garder dans mon carnet", filled="Questionnaire rempli le",
                  kept="Gardé dans votre carnet", resume="Reprendre", changes="Garder les changements", finish="Voir le bilan", set="Mettre un code", gate="Votre carnet est protégé",
                  open="Ouvrir", wrong="pas le bon", without="Continuer sans mon carnet", export="Exporter mon carnet", imp="Importer", done="Éléments ajoutés : 5",
                  bad="pas un carnet", breath="Respiration en 2 minutes", delete="Supprimer", confirm="Confirmer", erase="Effacer tout mon carnet")),
        ("en/", dict(start="Start my journal", add="Add to my journal", edit="Edit", save="Save", next="Next", aside="Set aside in my journal", keep="Keep in my journal", filled="Questionnaire completed on",
                     kept="Kept in your journal", resume="Resume", changes="Keep the changes", finish="See summary", set="Set a code", gate="Your journal is protected",
                     open="Open", wrong="not right", without="Continue without my journal", export="Export my journal", imp="Import", done="Items added: 5",
                     bad="not a Ma boussole journal", breath="2-Minute Breathing", delete="Delete", confirm="Confirm", erase="Erase my whole journal")),
    ):
        name = f"carnet /{lang}"
        ctx = browser.new_context(**phone, service_workers="block")
        page = ctx.new_page()
        seen = watch(page)

        def stored():
            return page.evaluate("localStorage.getItem('mbb-carnet')")

        def button(label):
            return page.get_by_role("button", name=label, exact=True)

        def visit(path):
            page.goto(f"{BASE}{lang}{path}", wait_until="networkidle")

        # Mon PCC, même navigateur : ni code, ni bouton, ni enregistrement (délai de l'historique raccourci)
        def in_mon_pcc(label):
            before = stored()
            same = browser.new_context(**phone, service_workers="block", storage_state=ctx.storage_state())
            same.add_init_script("const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => later(f, ms === 30000 ? 300 : ms, ...a);")
            host = same.new_page()
            host.route(f"{ORIGIN}/cadre", lambda r: r.fulfill(content_type="text/html", body=f'<iframe style="width:380px;height:700px" src="{BASE}{lang}breathing/"></iframe>'))
            host.goto(f"{ORIGIN}/cadre", wait_until="networkidle")
            frame = host.frames[1]
            frame.locator("main button:visible").first.click()
            host.wait_for_timeout(1500)
            blocked = frame.evaluate("document.querySelectorAll('[data-carnet], [inert]').length")
            after = host.evaluate("localStorage.getItem('mbb-carnet')")
            check(blocked == 0 and after == before, f"{name} : dans Mon PCC, exercice libre et rien d'enregistré ({label})")
            same.close()

        # Sans carnet, un exercice n'enregistre rien
        page.clock.install()
        visit("breathing/")
        page.locator("main button:visible").first.click()
        page.clock.fast_forward(40000)
        check(stored() is None, f"{name} : rien d'enregistré sans carnet")

        # Une fiche commencée crée le carnet à la demande, puis se reprend
        visit("thought-record/")
        page.locator("#tr-situation").fill("Situation <b>essai</b>")
        button(w["next"]).click()
        button(w["aside"]).click()
        check(stored() is None, f"{name} : accord demandé avant de garder")
        button(w["start"]).click()
        page.get_by_text(w["kept"]).wait_for()
        visit("notebook/")
        page.get_by_role("link", name=w["resume"], exact=True).click()
        button(w["next"]).click()
        page.locator("#tr-thought").fill("Pensée reprise")
        for _ in range(3):
            button(w["next"]).click()
        button(w["finish"]).click()
        check("Situation <b>essai</b>" in page.locator("details dl").inner_text(), f"{name} : fiche reprise là où elle en était")
        button(w["changes"]).click()
        page.get_by_text(w["kept"]).wait_for()

        # Inquiétude notée maintenant, à reprendre au moment prévu
        visit("worry-time/")
        page.locator("#worry-input").fill("Une inquiétude")
        page.locator("#worry-input").press("Enter")
        button(w["aside"]).click()
        page.get_by_text(w["kept"]).wait_for()

        # Historique : un exercice quitté aussitôt n'est pas noté ; un exercice fait l'est une fois
        visit("grounding/")
        page.locator("main button:visible").first.click()
        page.clock.fast_forward(5000)
        visit("breathing/")
        page.locator("main button:visible").first.click()
        page.clock.fast_forward(40000)
        page.wait_for_function("localStorage.getItem('mbb-carnet').includes('breathing')")
        visit("notebook/")
        activities = page.locator("[data-type=activity]").all_inner_texts()
        check(len(activities) == 1 and w["breath"] in activities[0], f"{name} : exercice noté dans l'historique")
        check(page.locator("[data-type=thought-record]").count() == 1 and page.get_by_role("link", name=w["resume"], exact=True).count() == 1, f"{name} : une seule entrée par fiche, inquiétude à reprendre")

        # Note : ajout, modification, HTML affiché comme du texte
        page.locator("#carnet-note").fill("Ma note")
        button(w["add"]).click()
        button(w["edit"]).click()
        page.locator("[data-type=note] textarea").fill("Note <img src=x onerror=alert(1)> modifiée")
        button(w["save"]).click()
        page.locator("[data-type=note] p", has_text="modifiée").wait_for()
        check(page.locator("[data-type=note] img").count() == 0, f"{name} : note modifiée, HTML sans effet")

        in_mon_pcc("carnet ouvert")

        # Questionnaire : rien sans accord, gardé, puis rouvert avec sa date et le message d'aide
        visit("self-tests/phq-9/")
        button("Commencer").click()
        for i in range(9):
            page.get_by_text(f"Question {i + 1} sur 9").wait_for()
            page.get_by_role("radio").nth(1).click()
            page.clock.run_for(300)
        page.locator("section .grid button").first.click()
        page.get_by_text("Votre score").wait_for()
        check("self-test" not in stored(), f"{name} : questionnaire non gardé sans accord")
        button(w["keep"]).click()
        page.get_by_text(w["kept"]).wait_for()
        visit("notebook/")
        test = page.locator("[data-type=self-test]")
        check("9 / 27" in test.inner_text() and "Symptômes" not in test.inner_text(), f"{name} : questionnaire dans le carnet, score sans interprétation")
        test.get_by_role("link", name=w["open"], exact=True).click()
        page.get_by_text("Votre score").wait_for()
        check(page.get_by_text(w["filled"]).count() == 1 and page.locator("main a[href='tel:3114']").count() > 0 and page.get_by_text("Pas du tout difficile(s)").count() == 1, f"{name} : questionnaire rouvert, avec le message d'aide")

        # Code : carnet chiffré, demandé à l'ouverture
        visit("settings/")
        button(w["set"]).click()
        page.locator("#new-code").fill("bleu42")
        page.locator("#new-code-2").fill("bleu43")
        button(w["save"]).click()
        page.locator("form [role=alert]").wait_for()
        check('"encrypted":false' in stored(), f"{name} : deux codes différents refusés")
        page.locator("#new-code-2").fill("bleu42")
        button(w["save"]).click()
        page.get_by_role("status").wait_for()
        check('"encrypted":true' in stored() and "modifiée" not in stored() and "breathing" not in stored(), f"{name} : contenu chiffré")
        with page.expect_download() as dl:
            button(w["export"]).click()
        backup = pathlib.Path(tempfile.mkdtemp()) / "carnet.json"
        dl.value.save_as(backup)
        check('"encrypted":true' in backup.read_text(encoding="utf-8"), f"{name} : fichier exporté chiffré")

        visit("breathing/")
        gate = page.get_by_role("dialog", name=w["gate"])
        gate.wait_for()
        check(page.evaluate("document.querySelector('main').closest('[data-derriere]').inert") and gate.locator("a[href='tel:3114']").count() == 1, f"{name} : code demandé à l'ouverture, 3114 visible")
        gate.locator("input[type=password]").fill("faux")
        gate.get_by_role("button", name=w["open"], exact=True).click()
        gate.get_by_text(w["wrong"]).wait_for()
        gate.get_by_role("button", name=w["without"]).click()
        page.locator("main button:visible").first.click()
        check(gate.count() == 0, f"{name} : exercices accessibles sans code")
        visit("resources/")
        check(gate.count() == 0, f"{name} : page d'aide ouverte sans code")
        visit("notebook/")
        gate.locator("input[type=password]").fill("bleu42")
        gate.get_by_role("button", name=w["open"], exact=True).click()
        page.locator("[data-type=note]").wait_for()
        check(gate.count() == 0, f"{name} : ouvert avec le bon code")

        # Absence de plus de 5 minutes : le carnet se referme
        away = "h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }"
        page.evaluate(away, True)
        page.clock.fast_forward(6 * 60000)
        page.evaluate(away, False)
        page.locator("main input[type=password]").wait_for()
        check("modifiée" not in page.content() and gate.count() == 0, f"{name} : refermé après une absence")

        in_mon_pcc("carnet protégé")
        ctx.close()

        # Autre téléphone : mauvais fichier refusé, code du fichier demandé, contenu retrouvé
        ctx = browser.new_context(**phone, service_workers="block")
        page = ctx.new_page()
        after = watch(page)
        visit("settings/")
        page.locator("input[type=file]").set_input_files({"name": "x.json", "mimeType": "application/json", "buffer": b'{"a":1}'})
        page.get_by_text(w["bad"]).wait_for()
        page.locator("input[type=file]").set_input_files(str(backup))
        for code, answer in (("faux", w["wrong"]), ("bleu42", w["done"])):
            page.locator("#import-code").fill(code)
            button(w["imp"]).click()
            page.get_by_text(answer).wait_for()
        visit("notebook/")
        check(page.locator("[data-type=note]", has_text="modifiée").count() == 1 and page.locator("[data-type]").count() == 5, f"{name} : carnet retrouvé sur un autre téléphone")

        # Suppression d'une entrée, puis de tout : le plan de Mon PCC n'est pas touché
        page.evaluate("localStorage.setItem('monpcc.v1', 'plan')")
        page.locator("[data-type=note]").get_by_role("button", name=w["delete"]).click()
        button(w["confirm"]).click()
        page.locator("[data-type=note]").wait_for(state="detached")
        visit("settings/")
        button(w["erase"]).click()
        button(w["confirm"]).click()
        page.get_by_role("status").wait_for()
        check(page.evaluate("[localStorage.getItem('mbb-carnet'), localStorage.getItem('monpcc.v1')]") == [None, "plan"], f"{name} : tout effacer, sans toucher à Mon PCC")
        check(not seen and not after, f"{name} : sans erreur {seen + after}")
        ctx.close()

    # Choix visibles au toucher : l'élément sélectionné est seul marqué, avec une coche et un contour
    options = {k: v for k, v in p.devices["Pixel 7"].items() if k != "default_browser_type"}
    for scheme in ("light", "dark"):
        ctx = browser.new_context(**options, locale="fr-FR", service_workers="block", color_scheme=scheme)
        page = ctx.new_page()
        for path, role, name in (("guided-breathing/", "button", "4-7-8"), ("sound-therapy/", "radio", ""), ("worry-time/", "button", "20 min")):
            page.goto(BASE + path, wait_until="networkidle")
            choice = page.get_by_role(role, name=name).first if name else page.get_by_role(role).nth(2)
            choice.tap()
            page.wait_for_timeout(400)
            state = choice.evaluate("""e => { const on = (x) => (x.getAttribute('aria-pressed') || x.getAttribute('aria-checked')) === 'true';
                const others = [...e.parentElement.children].filter((x) => x !== e && x.tagName === 'BUTTON');
                return { on: on(e), check: !!e.querySelector('svg, .iconify'), ring: getComputedStyle(e).boxShadow !== 'none', others: others.filter(on).length }; }""")
            check(state["on"] and state["check"] and state["ring"] and not state["others"], f"choix visible ({scheme}) : {path} {state}")
        check(">" not in [t.strip() for t in page.locator("button").all_inner_texts()], "aucun caractère parasite")
        ctx.close()

    # Balle anti-stress : visible sur le fond (3:1 au moins) et force du rebond réglable
    def luminance(rgb):
        r, g, b = (v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in (c / 255 for c in rgb))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b

    for scheme, lang, soft, strong in (("light", "", "Doux", "Fort"), ("dark", "en/", "Soft", "Strong")):
        ctx = browser.new_context(**phone, service_workers="block", color_scheme=scheme)
        page = ctx.new_page()
        seen = watch(page)
        distances = []
        for level in (soft, strong):
            page.goto(f"{BASE}{lang}stress-ball/", wait_until="networkidle")
            button = page.get_by_role("button", name=level)
            button.click()
            check(button.get_attribute("aria-pressed") == "true" and page.locator("main [aria-pressed=true]").count() == 1, f"balle ({scheme}) : rebond « {level} » choisi")
            page.evaluate("""() => { const b = document.querySelector('.ball'); let last; window.__distance = 0;
                const step = () => { const m = new DOMMatrix(getComputedStyle(b).transform);
                    if (last) window.__distance += Math.hypot(m.e - last.e, m.f - last.f);
                    last = m; requestAnimationFrame(step); }; step(); }""")
            box = page.locator(".ball").bounding_box()
            x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            page.mouse.move(x, y)
            page.mouse.down()
            for i in range(1, 9):
                page.mouse.move(x + 8 * i, y + 3 * i)
                page.wait_for_timeout(12)
            page.mouse.up()
            page.wait_for_timeout(4000)
            distances.append(round(page.evaluate("window.__distance")))
        check(distances[1] > 1.5 * distances[0] > 0, f"balle ({scheme}) : le rebond fort va plus loin que le doux {distances}")
        colors = page.evaluate("""() => { const css = (q) => getComputedStyle(document.querySelector(q));
            return [css('.ball').backgroundColor, css('main').backgroundColor, css('.stress-ball-container').backgroundImage]; }""")
        ball, main, image = ([tuple(map(int, c)) for c in re.findall(r"rgb\((\d+), (\d+), (\d+)\)", v)] for v in colors)
        ratios = [(max(a, b) + 0.05) / (min(a, b) + 0.05) for a in map(luminance, ball) for b in map(luminance, image or main)]
        check(ratios and min(ratios) >= 3, f"balle ({scheme}) : visible sur le fond {[round(r, 1) for r in ratios]}")
        check(not seen, f"balle ({scheme}) : sans erreur {seen}")
        ctx.close()

    # Scan corporel : voix, extrait, durée, pause, zone passée, séance jusqu'au bout (sons accélérés 16 fois)
    # Le bandeau d'installation, testé plus bas, est masqué : en apparaissant, il recevrait les touchers à la place des boutons
    fast = """try { localStorage.setItem('mbb-install-dismissed-until', 'never'); } catch { /* page vide */ }
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () { (window.__sons ||= []).push(this.src); this.addEventListener('ended', () => { window.__duree = this.duration; }); this.defaultPlaybackRate = this.playbackRate = window.__lent ? 1 : 16; return play.call(this); };"""
    for lang, texts in (("", ("Victor", "Écouter un extrait", "5 min", "Commencer", "Passer cette zone", "Pause", "Reprendre", "Le parcours est terminé")),
                        ("en/", ("Victor", "Play a sample", "5 min", "Start", "Skip this area", "Pause", "Resume", "The body scan is over"))):
        name, sample, length, begin, skip, pause, resume, done = texts
        options = {k: v for k, v in p.devices["Pixel 7"].items() if k != "default_browser_type"}
        ctx = browser.new_context(**options, locale="fr-FR", service_workers="block")
        ctx.add_init_script(fast)
        page = ctx.new_page()
        seen = watch(page)
        sounds = []
        page.on("response", lambda r: sounds.append((r.status, r.url)) if "/body-scan/" in r.url and r.url.endswith(".mp3") else None)
        page.goto(f"{BASE}{lang}body-scan/", wait_until="networkidle")
        voice = page.get_by_role("button", name=name).first
        voice.tap()
        check(voice.get_attribute("aria-pressed") == "true" and page.locator("[aria-pressed=true]").count() == 2, f"scan corporel /{lang} : voix choisie, seule marquée")
        page.get_by_role("button", name=sample).first.tap()
        page.wait_for_timeout(500)
        check(any("/elise/p01" in u for _, u in sounds), f"scan corporel /{lang} : extrait d'une voix")
        page.get_by_role("button", name=length, exact=True).tap()
        page.evaluate("window.__avant = window.__sons.length")
        page.get_by_role("button", name=begin, exact=True).tap()
        title = page.locator("main h2").first
        page.evaluate("window.__lent = true")
        page.get_by_role("button", name=skip).tap()
        page.wait_for_timeout(800)
        before = title.inner_text()
        page.get_by_role("button", name=pause, exact=True).tap()
        page.wait_for_timeout(400)
        clock = page.locator("main .font-mono").inner_text()
        page.wait_for_timeout(1500)
        after = page.locator("main .font-mono").inner_text()
        check(after == clock and re.match(r"4:[0-5]\d$", clock), f"scan corporel /{lang} : pause ({clock}, {after})")
        page.evaluate("window.__lent = false")
        page.get_by_role("button", name=resume, exact=True).tap()
        page.get_by_text(done).wait_for(timeout=60000)
        # Écran éteint, Android refuse de lancer un nouveau son : la séance n'en a qu'un, après le silence du chargement
        check(page.evaluate("new Set(window.__sons.slice(window.__avant)).size") == 2, f"scan corporel /{lang} : séance en un seul son")
        good = {u for status, u in sounds if status == 200}
        check(before and len([u for u in good if "/victor/" in u]) == 14 and len(good) == len({u for _, u in sounds}), f"scan corporel /{lang} : séance de 5 minutes jusqu'au bout")
        check(not seen, f"scan corporel /{lang} : sans erreur {seen}")
        ctx.close()
        # Son absent : le texte continue
        ctx = browser.new_context(**options, locale="fr-FR", service_workers="block")
        ctx.add_init_script(fast)
        page = ctx.new_page()
        page.route("**/body-scan/**/*.mp3", lambda r: r.abort())
        page.goto(f"{BASE}{lang}body-scan/", wait_until="networkidle")
        page.get_by_role("button", name=begin, exact=True).tap()
        page.get_by_role("alert").wait_for(timeout=5000)
        first = page.locator("main h2").first.inner_text()
        page.wait_for_function("t => document.querySelector('main h2').innerText !== t", arg=first, timeout=15000)
        check(True, f"scan corporel /{lang} : sans le son, le texte continue")
        ctx.close()

    # Sons de la nature : son et durée au choix, changement en cours d'écoute, pause, écoute jusqu'au bout, son absent
    for lang, texts in (("", ("Pluie", "Pluie fine", "5 min", "15 min", "Écouter", "Vent", "Vent du soir", "Pause", "Reprendre", "L'écoute est terminée", "Arrêter")),
                        ("en/", ("Rain", "Fine rain", "5 min", "15 min", "Listen", "Wind", "Evening wind", "Pause", "Resume", "Listening time is over", "Stop"))):
        group, name, length, longer, begin, other_group, other, pause, resume, done, stop = texts
        options = {k: v for k, v in p.devices["Pixel 7"].items() if k != "default_browser_type"}
        ctx = browser.new_context(**options, locale="fr-FR", service_workers="block")
        ctx.add_init_script("window.__lent = true;" + fast)
        page = ctx.new_page()
        seen = watch(page)
        page.goto(f"{BASE}{lang}nature-sounds/", wait_until="networkidle")
        clock = page.locator("main .font-mono")
        seconds = lambda: (lambda m, s: int(m) * 60 + int(s))(*clock.inner_text().split(":"))
        page.locator("main h3").get_by_role("button", name=group).tap()
        check(page.locator("[aria-expanded=true][aria-controls^=nature]").count() == 1, f"sons de la nature /{lang} : une seule catégorie ouverte")
        page.get_by_role("button", name=re.compile(f"^{name}")).tap()
        page.get_by_role("button", name=longer, exact=True).tap()
        check(page.locator("[aria-pressed=true]").count() == 2, f"sons de la nature /{lang} : son et durée seuls marqués")
        page.get_by_role("button", name=begin, exact=True).tap()
        page.wait_for_timeout(2500)
        check(890 < seconds() < 900, f"sons de la nature /{lang} : 15 minutes ({clock.inner_text()})")
        page.get_by_role("button", name=stop, exact=True).tap()
        page.get_by_role("button", name=length, exact=True).tap()
        page.evaluate("window.__lent = false; window.__avant = window.__sons.length")
        page.get_by_role("button", name=begin, exact=True).tap()
        page.wait_for_timeout(2500)
        page.evaluate("window.__lent = true")
        page.locator("main h3").get_by_role("button", name=other_group).tap()
        page.get_by_role("button", name=re.compile(f"^{other}")).tap()
        page.get_by_role("button", name=pause, exact=True).wait_for()
        page.wait_for_timeout(700)
        before = seconds()
        check(before < 290 and page.locator("main h2").first.inner_text() == other, f"sons de la nature /{lang} : autre son, à la même position ({clock.inner_text()})")
        page.get_by_role("button", name=pause, exact=True).tap()
        page.wait_for_timeout(300)
        held = seconds()
        page.wait_for_timeout(1300)
        check(seconds() == held, f"sons de la nature /{lang} : pause")
        page.evaluate("window.__lent = false")
        page.get_by_role("button", name=resume, exact=True).tap()
        page.get_by_text(done).wait_for(timeout=40000)
        # Deux sons choisis, chacun précédé du silence du chargement : rien d'autre n'est lancé
        check(page.evaluate("new Set(window.__sons.slice(window.__avant)).size") == 4, f"sons de la nature /{lang} : écoute jusqu'au bout, un seul son")
        check(not seen, f"sons de la nature /{lang} : sans erreur {seen}")
        page.route("**/nature-sounds/*.mp3", lambda r: r.abort())
        page.goto(f"{BASE}{lang}nature-sounds/", wait_until="networkidle")
        page.get_by_role("button", name=begin, exact=True).tap()
        page.get_by_role("alert").wait_for(timeout=5000)
        check(page.get_by_role("button", name=begin, exact=True).count() == 1, f"sons de la nature /{lang} : son absent signalé")
        ctx.close()

    # Visualisation apaisante : un seul son pour la séance (écran éteint), pause, texte qui suit, son absent
    for lang, (begin, pause, resume, done) in (("", ("Jouer", "Pause", "Reprendre", "Visualisation Terminée")),
                                               ("en/", ("Play", "Pause", "Resume", "Visualization Complete"))):
        for missing in (False, True):
            label = f"visualisation /{lang}{' sans le son' if missing else ''}"
            ctx = browser.new_context(**options, locale="fr-FR", service_workers="block")
            ctx.add_init_script(fast)
            page = ctx.new_page()
            seen = watch(page)
            if missing:
                page.route("**/peaceful-visualization/**/*.mp3", lambda r: r.abort())
            page.goto(f"{BASE}{lang}peaceful-visualization/", wait_until="networkidle")
            if not missing:  # anciens enregistrements gardés en mémoire : effacés, sans toucher aux autres sons
                page.evaluate("""async (base) => {
                    const cache = await caches.open('mbb-audios');
                    for (const f of ['peaceful-visualization/fr/cozyRainyCabin/01.mp3', 'peaceful-visualization/fr/cozyRainyCabin/p01.mp3', 'nature-sounds/waves.mp3'])
                        await cache.put(`${base}audios/${f}`, new Response('x'));
                }""", BASE)
                page.reload(wait_until="networkidle")
                left = page.evaluate("async () => (await (await caches.open('mbb-audios')).keys()).map((r) => r.url.split('/').pop()).sort()")
                check(left == ["p01.mp3", "waves.mp3"], f"{label} : anciens sons effacés ({left})")
            page.evaluate("""() => { window.__lent = true; window.__textes = new Set();
                new MutationObserver(() => { const p = document.querySelector('canvas ~ div p'); if (p) __textes.add(p.innerText); })
                    .observe(document.body, { subtree: true, childList: true, characterData: true }); }""")
            page.locator("main").get_by_role("button", name=begin, exact=True).first.tap()
            page.get_by_role("button", name=pause, exact=True).tap()
            page.get_by_role("button", name=resume, exact=True).wait_for(timeout=3000)
            check(page.get_by_role("alert").count() == (1 if missing else 0), f"{label} : pause, message sur le son")
            page.evaluate("window.__lent = false")
            page.get_by_role("button", name=resume, exact=True).tap()
            page.get_by_text(done).wait_for(timeout=40000)
            sons, textes, duree = page.evaluate("[new Set(__sons).size, __textes.size, Math.round(__duree)]")
            check(sons == 2 and textes == 16 and not seen, f"{label} : séance entière en un seul son ({sons}, {textes}) {seen}")
            check(255 <= duree <= 330, f"{label} : séance d'environ 5 minutes ({duree} s)")
            ctx.close()

    # Installation sur téléphone : bandeau, guide de l'appareil utilisé en premier, « Ne plus proposer » respecté
    for device, first in (("iPhone 14", "Sur iPhone ou iPad"), ("Pixel 7", "Sur Android")):
        options = {k: v for k, v in p.devices[device].items() if k != "default_browser_type"}
        ctx = browser.new_context(**options, locale="fr-FR", service_workers="block")
        page = ctx.new_page()
        seen = watch(page)
        page.goto(BASE, wait_until="networkidle")
        page.locator("#install-title").wait_for(timeout=8000)
        page.get_by_role("link", name="Guide pas à pas").click()
        page.wait_for_url("**/install")
        page.locator("#install-title").wait_for(state="detached", timeout=3000)
        check(page.locator("article h2").first.inner_text() == first and not page.locator("#install-title").count(), f"{device} : guide d'installation")
        page.goto(BASE, wait_until="networkidle")
        page.locator("#install-title").wait_for(timeout=8000)
        page.get_by_role("button", name="Ne plus proposer").click()
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(3500)
        check(not page.locator("#install-title").count(), f"{device} : « Ne plus proposer » respecté")
        page.get_by_role("button", name="Ouvrir le menu").click()
        page.get_by_role("button", name="Installer l'application").click()
        page.locator("#install-title").wait_for(timeout=3000)
        check(not seen, f"{device} : installation toujours possible depuis le menu {seen}")
        ctx.close()

    # Le bandeau ne recouvre pas un exercice : il attend la sortie, sauf s'il est demandé depuis le menu
    options = {k: v for k, v in p.devices["Pixel 7"].items() if k != "default_browser_type"}
    for lang, menu, item, name in (("", "Ouvrir le menu", "Installer l'application", "français"), ("en/", "Open menu", "Install the app", "anglais")):
        ctx = browser.new_context(**options, locale="fr-FR", service_workers="block")
        page = ctx.new_page()
        page.goto(f"{BASE}{lang}grounding/", wait_until="networkidle")
        page.wait_for_timeout(4000)
        check(not page.locator("#install-title").count(), f"bandeau absent pendant un exercice ({name})")
        page.get_by_role("link", name=re.compile("Retour|Back")).first.evaluate("(a) => a.click()")
        page.locator("#install-title").wait_for(timeout=5000)
        page.go_back()
        page.locator("#install-title").wait_for(state="detached", timeout=5000)
        check(True, f"bandeau affiché à la sortie de l'exercice seulement ({name})")
        page.get_by_role("button", name=menu).tap()
        page.get_by_role("button", name=item).tap()
        page.locator("#install-title").wait_for(timeout=3000)
        check(True, f"bandeau ouvert depuis le menu, même sur un exercice ({name})")
        ctx.close()

    # 6. Hors connexion
    raw_keys = re.compile(r"\b(?!www\.)[a-z][A-Za-z]+\.[a-zA-Z]+\.[a-zA-Z0-9.]+\b")  # texte manquant : « grounding.exercise.title »
    exercises = ["breathing", "guided-breathing", "grounding", "thought-record", "self-compassion", "body-scan", "nature-sounds", "notebook"]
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
    browser.close()

print(f"\n{len(problems)} échec(s)" if problems else "\nTout est bon.")
raise SystemExit(1 if problems else 0)

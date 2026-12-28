"""Tests du site construit (.output/public) dans un navigateur, en taille téléphone.

Vérifie : pages sans erreur, politique de sécurité (CSP) présente et non enfreinte,
aucun appel extérieur, export PDF des questionnaires et de la fiche pensée,
mode intégré (Mon PCC), carnet de bord, humeur et courbes, versions adulte et ado des textes, thème clair ou sombre, et fonctionnement hors connexion.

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
CARE = re.compile(r"hôpital|foyer|équipe|soignant|hospital|supported housing|care team|night staff|health professional", re.I)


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

    # Ressources d'aide : étiquettes, pays déduit de l'appareil ou choisi, et messages d'aide du même pays
    for lang, zone, tel, auto, other, text in (
        ("", "Europe/Paris", "3114", "Automatique : France", "Belgique", "24 h/24 et 7 j/7"),
        ("en/", "Europe/London", "116123", "Automatic: United Kingdom", "Belgium", "24/7"),
    ):
        name = f"aide {'en anglais' if lang else 'en français'}"
        local = browser.new_context(**phone, timezone_id=zone, service_workers="block")
        tab = local.new_page()
        tab_seen = watch(tab)
        tab.goto(f"{BASE}{lang}resources/", wait_until="networkidle")
        choice = tab.locator("main select")
        check(choice.locator("option:checked").inner_text() == auto and tab.locator(f"main a[href='tel:{tel}']").count() == 1, f"{name} : pays de l'appareil")
        check(tab.evaluate("localStorage.getItem('mbb-country')") is None, f"{name} : pays déduit, rien d'enregistré")
        labels = tab.locator("main nav a")
        titles = tab.locator("main section h2")
        check(labels.count() == titles.count() > 5, f"{name} : {labels.count()} étiquettes, une par rubrique")
        labels.last.click()
        tab.wait_for_timeout(1200)
        check(titles.last.evaluate("(h) => h === document.activeElement && h.getBoundingClientRect().top >= 60 && h.getBoundingClientRect().top < innerHeight"), f"{name} : une étiquette mène à sa rubrique")
        check(tab.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{name} : pas de débordement")
        choice.select_option(label=other)
        check(tab.locator("main a[href='tel:080032123']").count() == 1 and not tab.locator(f"main a[href='tel:{tel}']").count(), f"{name} : autre pays choisi")
        tab.goto(f"{BASE}{lang}self-tests/", wait_until="networkidle")
        alert = tab.get_by_role("alert").first
        check("0800 32 123" in alert.inner_text() and "3114" not in alert.inner_text() and text in alert.inner_text(), f"{name} : message d'aide du pays choisi, gardé au retour")
        tab.goto(f"{BASE}{lang}settings/", wait_until="networkidle")
        check(tab.locator("main select option:checked").inner_text() == other, f"{name} : choix repris dans les Réglages")
        tab.locator("main select").select_option("")
        check(tab.evaluate("localStorage.getItem('mbb-country')") is None, f"{name} : retour au pays de l'appareil")
        check(not tab_seen, f"{name} : sans erreur ni appel extérieur {tab_seen}")
        local.close()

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
        def leave_and_return():
            page.evaluate(away, True)
            page.clock.fast_forward(6 * 60000)
            page.evaluate(away, False)

        def unlock():
            gate.locator("input[type=password]").fill("bleu42")
            gate.get_by_role("button", name=w["open"], exact=True).click()
            gate.wait_for(state="detached")

        leave_and_return()
        page.locator("main input[type=password]").wait_for()
        check("modifiée" not in page.content() and gate.count() == 0, f"{name} : refermé après une absence")

        # Fiche du carnet affichée pendant l'absence : recouverte, retrouvée avec le code, quittée sans lui
        page.locator("main input[type=password]").fill("bleu42")
        page.locator("main").get_by_role("button", name=w["open"], exact=True).click()
        page.locator("[data-type=self-test]").get_by_role("link", name=w["open"], exact=True).click()
        score = page.get_by_text("Votre score")
        score.wait_for()
        leave_and_return()
        gate.wait_for()
        check(not score.is_visible() and gate.locator("a[href='tel:3114']").count() == 1, f"{name} : questionnaire masqué après une absence")
        unlock()
        check(score.is_visible(), f"{name} : questionnaire retrouvé avec le code")
        leave_and_return()
        gate.get_by_role("button", name=w["without"]).click()
        gate.wait_for(state="detached")
        check(score.count() == 0 and page.url.rstrip("/") == f"{BASE}{lang}".rstrip("/"), f"{name} : sans le code, retour à l'accueil {page.url}")

        # Exercice en cours sans fiche du carnet : jamais interrompu
        visit("thought-record/")
        unlock()
        page.locator("#tr-situation").fill("En cours")
        leave_and_return()
        page.wait_for_timeout(300)
        check(gate.count() == 0 and page.locator("#tr-situation").input_value() == "En cours", f"{name} : exercice en cours non interrompu")

        # Nuit : jamais recouverte, même avec une fiche du carnet derrière elle
        visit("better-sleep/")
        page.locator(".sektion .grid button").nth(1).click()
        page.locator(".sektion input[type=text]").fill("Un rituel")
        page.locator(".sektion input[type=text]").press("Enter")
        button(w["keep"]).click()
        page.locator("main input[type=password]").fill("bleu42")
        page.locator("main [data-carnet]").get_by_role("button", name=w["open"], exact=True).click()
        page.get_by_text(w["kept"]).wait_for()
        page.locator(".sektion button.mb-4").click()
        page.locator(".sektion .grid button").first.click()
        night = page.locator("dialog")
        night.locator("[aria-pressed]").first.click()
        night.locator("textarea").fill("Pensée")
        leave_and_return()
        page.wait_for_timeout(300)
        check(gate.count() == 0 and night.locator("textarea").input_value() == "Pensée" and night.locator("a[href='tel:3114']").is_visible(), f"{name} : écran de nuit non recouvert")
        page.keyboard.press("Escape")
        gate.wait_for()
        unlock()

        # Carnet refermé pendant un enregistrement : la note est gardée, chiffrée, et le carnet reste fermé
        visit("notebook/")
        unlock()
        page.evaluate("""away => {
            const decrypt = crypto.subtle.decrypt.bind(crypto.subtle), now = Date.now;
            crypto.subtle.decrypt = (...a) => {
                const result = decrypt(...a);
                crypto.subtle.decrypt = decrypt;
                eval(away)(true); Date.now = () => now() + 6 * 60000; eval(away)(false); Date.now = now;
                return result;
            };
        }""".replace("eval(away)", f"({away})"), "")
        page.locator("#carnet-note").fill("Note tardive")
        button(w["add"]).click()
        page.locator("main input[type=password]").wait_for()
        page.wait_for_timeout(300)
        check('"encrypted":true' in stored() and "tardive" not in stored() and page.locator("[data-type]").count() == 0, f"{name} : refermé pendant un enregistrement, toujours chiffré")
        page.locator("main input[type=password]").fill("bleu42")
        page.locator("main").get_by_role("button", name=w["open"], exact=True).click()
        page.locator("[data-type=note]", has_text="tardive").wait_for()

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

        # Code du fichier : 6 caractères au moins, demandé deux fois
        visit("settings/")
        for first, second in (("bleu4", "bleu4"), ("bleu42", "bleu43")):
            page.locator("#file-code").fill(first)
            page.locator("#file-code-2").fill(second)
            button(w["export"]).click()
            page.locator("form [role=alert]").wait_for()
        check(page.get_by_role("status").count() == 0, f"{name} : code du fichier trop court ou mal répété refusé")
        page.locator("#file-code-2").fill("bleu42")
        with page.expect_download() as dl:
            button(w["export"]).click()
        dl.value.save_as(backup)
        check('"encrypted":true' in backup.read_text(encoding="utf-8"), f"{name} : fichier protégé par son propre code")
        visit("notebook/")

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

    # Humeur du jour et courbes : un appui, une valeur par jour, message d'aide du dernier PHQ-9, rien sur les autres
    for lang, scheme, w in (
        ("", "light", dict(start="Commencer mon carnet", noted="C'est noté.", removed="C'est retiré.", filter="Humeur", row="Mon humeur : 4 / 10", year="1 an", read="4 / 10", table="Voir les valeurs", open="Ouvrir", help="Vous n’êtes pas seul(e)")),
        ("en/", "dark", dict(start="Start my journal", noted="Noted.", removed="Removed.", filter="Mood", row="My mood: 4 / 10", year="1 year", read="4 / 10", table="See the values", open="Open", help="You are not alone")),
    ):
        name = f"humeur /{lang}"
        ctx = browser.new_context(**phone, service_workers="block", color_scheme=scheme, timezone_id="Europe/Paris")
        page = ctx.new_page()
        seen = watch(page)
        page.clock.install(time="2027-01-20T22:50:00Z")  # 23 h 50 à Paris
        page.goto(f"{BASE}{lang}notebook/", wait_until="networkidle")
        check(page.locator("[data-mood-today]").count() == 0, f"{name} : rien à noter sans carnet")
        page.get_by_role("button", name=w["start"], exact=True).click()
        scale = page.locator("[data-mood-today] fieldset button")
        stored = lambda: [(e["data"]["day"], e["data"]["value"]) for e in page.evaluate("JSON.parse(localStorage.getItem('mbb-carnet')).carnet.entries") if e["type"] == "mood"]
        status = page.locator("[data-mood-today] [role=status]")
        for n in (6, 4):
            scale.nth(n).click()
            page.wait_for_function("n => document.querySelectorAll('[data-mood-today] fieldset button')[n].getAttribute('aria-pressed') === 'true'", arg=n)
        check(stored() == [("2027-01-20", 4)] and w["noted"] in status.inner_text(), f"{name} : un appui enregistre, le second remplace {stored()}")
        scale.nth(4).click()
        status.get_by_text(w["removed"]).wait_for()
        check(stored() == [], f"{name} : nouvel appui, note retirée")
        scale.nth(4).click()
        status.get_by_text(w["noted"]).wait_for()
        check(page.locator("[data-curve]").count() == 0, f"{name} : pas de courbe avec une seule valeur")
        # Page restée ouverte après minuit : un appui sur la note d'hier ne l'efface pas
        page.clock.fast_forward(30 * 60000)
        scale.nth(4).click()
        page.wait_for_timeout(300)
        check(stored() == [("2027-01-20", 4)], f"{name} : après minuit, la note de la veille reste {stored()}")
        scale.nth(7).click()
        page.locator("[data-curve=mood] svg").wait_for()
        check(stored() == [("2027-01-20", 4), ("2027-01-21", 7)], f"{name} : nouveau jour, nouvelle note {stored()}")

        # Carnet plus rempli : humeurs plus anciennes, deux PHQ-9 (le dernier appelle le message d'aide), deux WHO-5, un seul GAD-7
        def test(i, day, slug, answers):
            return {"id": f"essai-{i:04}", "type": "self-test", "created": f"{day}T10:00:00.000Z", "updated": f"{day}T10:00:00.000Z", "data": {"slug": slug, "answers": answers, "extra": None}}
        tests = [test(1, "2026-11-02", "phq-9", [2] * 8 + [0]), test(2, "2027-01-10", "phq-9", [1] * 9), test(3, "2026-11-02", "who-5", [1] * 5), test(4, "2027-01-10", "who-5", [3] * 5), test(5, "2027-01-10", "gad-7", [1] * 7)]
        moods = [{"id": f"mood-{d}", "type": "mood", "created": f"{d}T10:00:00.000Z", "updated": f"{d}T10:00:00.000Z", "data": {"day": d, "value": v}} for d, v in (("2026-09-01", 2), ("2026-12-28", 5), ("2026-12-30", 3), ("2027-01-15", 6))]
        page.evaluate("""more => { const c = JSON.parse(localStorage.getItem('mbb-carnet')); c.carnet.entries.push(...more); localStorage.setItem('mbb-carnet', JSON.stringify(c)); }""", tests + moods)
        page.goto(f"{BASE}{lang}notebook/", wait_until="networkidle")
        curve = page.locator("[data-curve=mood]")
        curve.locator("svg").wait_for()
        dots = lambda: curve.locator("circle").count() - 1  # un cercle de plus marque le point choisi
        month = dots()
        curve.get_by_role("button", name=w["year"], exact=True).click()
        check((month, dots()) == (5, 6), f"{name} : courbe sur un mois puis un an {month}, {dots()}")
        readout = curve.locator("[data-readout]")
        latest = readout.inner_text()
        box = curve.locator("svg").bounding_box()
        page.mouse.click(box["x"] + box["width"] * 0.62, box["y"] + 60)
        check("7 / 10" in latest and "2 / 10" in readout.inner_text(), f"{name} : toucher la courbe donne la valeur du jour {latest} | {readout.inner_text()}")
        curves = page.locator("[data-test]").evaluate_all("l => l.map(e => e.dataset.test)")
        phq, who = page.locator("[data-test=phq-9]"), page.locator("[data-test=who-5]")
        check(curves == ["phq-9", "who-5"], f"{name} : questionnaires gardés deux fois seulement {curves}")
        check(phq.get_by_text(w["help"]).count() == 1 and phq.locator("a[href='tel:3114']").count() == 1 and who.get_by_role("alert").count() == 0, f"{name} : message d'aide sous le PHQ-9 concerné")
        check("9 / 27" in phq.locator("[data-readout]").inner_text() and "60 / 100 %" in who.locator("[data-readout]").inner_text() and "Symptômes" not in phq.inner_text(), f"{name} : scores sans interprétation")
        page.get_by_role("button", name=w["filter"], exact=True).click()
        rows = page.locator("[data-type]").evaluate_all("l => l.map(e => e.dataset.type)")
        check(len(rows) == 6 and set(rows) == {"mood"} and page.locator("[data-type=mood]", has_text=w["row"]).count() == 1, f"{name} : humeurs dans l'historique")
        check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{name} : rien ne dépasse de l'écran")
        phq.get_by_text(w["table"]).click()
        phq.get_by_role("link", name=w["open"], exact=True).first.click()
        page.get_by_text("Votre score").wait_for()
        check("carnet=essai-0002" in page.url, f"{name} : questionnaire rouvert depuis sa courbe")
        check(not seen, f"{name} : sans erreur {seen}")
        ctx.close()

    # Petites activités et Mieux dormir : versions adulte et ado, une seule fois sans carnet, puis suivi sur plusieurs jours
    for lang, w in (
        ("", dict(settings="Réglages", teen="Ado", vous="choisie par vous", tu="Ici, tu choisis", later="Plus tard", now="Maintenant", skip="Passer", next="Suivant", ex="Exemples", item="Je dessine", yes="Oui, ça va",
                  keep="Garder dans mon carnet", start="Commencer mon carnet", kept="Gardé dans votre carnet", resume="Reprendre", back="Tu avais prévu",
                  done="C'est fait", finish="Voir le bilan", up="Quelque chose a bougé", pdf="Télécharger en PDF", changes="Garder les changements", review="Relire mon carnet",
                  night="Je n'arrive pas à dormir, là, maintenant", thoughts="Mes pensées tournent", leaves="Les feuilles sur la rivière", close="Fermer", evening="Je prépare ma soirée", add="Ajouter", home="Retour",
                  day="Je change une chose dans mes journées", ongoing="En cours : Je prends la lumière du jour le matin", trial="j'essaie ceci", rested="Reposé·e", addnote="Ajouter ma note", keepit="Je le garde", today="Ta note de ce matin", other="Choisir autre chose")),
        ("en/", dict(settings="Settings", teen="Teen", vous="chosen by you", tu="you choose just one", later="Later", now="Now", skip="Skip", next="Next", ex="Examples", item="I draw", yes="Yes, that's OK",
                     keep="Keep in my journal", start="Start my journal", kept="Kept in your journal", resume="Resume", back="You had planned",
                     done="Done", finish="See summary", up="Something has shifted", pdf="Download as PDF", changes="Keep the changes", review="Read my journal again",
                     night="I can't sleep, right now", thoughts="My thoughts are racing", leaves="Leaves on a Stream", close="Close", evening="I prepare my evening", add="Add", home="Back",
                     day="I change one thing in my days", ongoing="In progress: I get some daylight in the morning", trial="I am trying this", rested="Rested", addnote="Add my note", keepit="I am keeping it", today="Your note for this morning", other="Choose something else")),
    ):
        name = f"nouveaux outils /{lang}"
        ctx = browser.new_context(**phone, service_workers="block", timezone_id="Europe/Paris")
        ctx.add_init_script("try { localStorage.setItem('mbb-install-dismissed-until', 'never'); } catch { /* page vide */ }")
        page = ctx.new_page()
        seen = watch(page)
        page.clock.install(time="2026-12-25T09:00:00")
        button = lambda label: page.get_by_role("button", name=label, exact=True)
        main = page.locator("main")

        def visit(path):
            page.goto(f"{BASE}{lang}{path}", wait_until="networkidle")

        def stored():
            return page.evaluate("localStorage.getItem('mbb-carnet')") or ""

        # Version des textes : choisie dans les réglages, sans carnet, et retrouvée au rechargement
        visit("small-activities/")
        check(w["vous"] in main.inner_text(), f"{name} : version adulte par défaut")
        visit("settings/")
        button(w["teen"]).click()
        check(button(w["teen"]).get_attribute("aria-pressed") == "true" and page.locator("[aria-labelledby=version-title] [aria-pressed=true]").count() == 1, f"{name} : version ado choisie dans les réglages")
        visit("small-activities/")
        page.get_by_text(w["tu"]).wait_for()
        check(page.evaluate("localStorage.getItem('mbb-version')") == "teen", f"{name} : version ado gardée")

        # Activité prévue : exemples à la demande, HTML saisi sans effet, gardée puis reprise trois jours après
        button(w["later"]).click()
        button("3").click()
        button(w["next"]).click()
        check(page.locator("[data-exemples]").count() == 0 and button(w["next"]).is_disabled(), f"{name} : exemples masqués, activité à écrire d'abord")
        button(w["ex"]).click()
        button(w["item"]).click()
        check(page.locator("#sa-activity").input_value() == w["item"], f"{name} : exemple ado repris")
        page.locator("#sa-activity").fill("Dessin <img src=x onerror=alert(1)>")
        button(w["next"]).click()
        button(w["yes"]).click()
        button(w["next"]).click()
        page.locator("#sa-plan").fill("Samedi, cuisine")
        button(w["next"]).click()
        text = pdf_text(page, button(w["pdf"]))
        check("Dessin <img" in text and "Samedi" in text and "____" in text, f"{name} : PDF de l'activité prévue, avec des lignes à remplir")
        check(not stored(), f"{name} : rien d'enregistré sans accord")
        button(w["keep"]).click()
        button(w["start"]).click()
        page.get_by_text(w["kept"]).wait_for()
        page.clock.set_system_time("2026-12-28T09:00:00")
        visit("notebook/")
        check("Samedi, cuisine" in main.inner_text(), f"{name} : activité prévue à reprendre")
        page.get_by_role("link", name=w["resume"], exact=True).click()
        page.get_by_text(w["back"]).wait_for()
        button(w["done"]).click()
        button("5").click()
        page.locator("#sa-learned").fill("Ça détend")
        page.get_by_role("checkbox").check()
        button(w["finish"]).click()
        check(w["up"] in main.inner_text() and page.locator("main dl img").count() == 0, f"{name} : bilan de l'activité")
        button(w["changes"]).click()
        page.get_by_text(w["kept"]).wait_for()
        visit("small-activities/")
        page.get_by_text(w["review"]).click()
        check("Ça détend" in main.inner_text(), f"{name} : notes relues")
        button(w["now"]).click()
        button(w["skip"]).click()
        check(button("Dessin <img src=x onerror=alert(1)>").count() == 1, f"{name} : activité à refaire proposée")

        # Grand public : rien ne suppose que la personne est hospitalisée ou déjà suivie (la tablette garde ces phrases)
        visit("small-activities/")
        button(w["now"]).click()
        button(w["skip"]).click()
        button(w["ex"]).click()
        shown = page.locator("[data-exemples] [role=group]")
        check(shown.count() == 5 and not CARE.search(page.locator("[data-exemples]").inner_text()), f"{name} : exemples de la vie courante ({shown.count()} familles)")
        for part in (None, "night", "day"):
            visit("better-sleep/")
            page.locator("details").evaluate_all("l => l.forEach((d) => { d.open = true })")
            if part:
                button(w[part]).click()
            found = CARE.search(page.locator("body").inner_text())
            check(not found, f"{name} : Mieux dormir ({part or 'accueil'}) sans allusion à un suivi {found and found[0] or ''}")

        # Nuit : plein écran sombre, 3114, rien n'est gardé sans demande
        visit("better-sleep/")
        button(w["night"]).click()
        night = page.get_by_role("dialog")
        night.get_by_role("button", name=w["thoughts"]).click()
        night.locator("textarea").fill("Pensée de la nuit")
        look = night.evaluate("e => [getComputedStyle(e).backgroundColor, e.getBoundingClientRect().height >= innerHeight]")
        check(look[1] and night.locator("a[href='tel:3114']").count() == 1 and night.get_by_role("link", name=w["leaves"]).count() == 1, f"{name} : écran de nuit {look}")
        night.get_by_role("button", name=w["close"]).click()
        check(night.count() == 0 and "nuit" not in stored(), f"{name} : pensées de la nuit effacées")
        button(w["night"]).click()
        night.get_by_role("button", name=w["thoughts"]).click()
        night.locator("textarea").fill("Pensée de la nuit")
        night.get_by_role("button", name=w["keep"]).click()
        night.get_by_role("button", name=w["keep"]).wait_for(state="detached")
        check("Pensée de la nuit" in stored(), f"{name} : pensées de la nuit gardées sur demande")
        page.keyboard.press("Escape")
        night.wait_for(state="detached")

        # Soir : rituel gardé, liste de tâches dans le PDF seulement
        button(w["evening"]).click()
        for item in ("Un", "Deux"):
            page.get_by_role("textbox").first.fill(item)
            button(w["add"]).click()
        page.locator("[data-rituel] li").nth(1).get_by_role("button").first.click()
        check(re.sub(r"\s+", " ", page.locator("[data-rituel]").inner_text()) == "1. Deux 2. Un", f"{name} : rituel dans l'ordre choisi")
        page.locator("#bs-todo").fill("Tâche secrète")
        check("Tâche secrète" in pdf_text(page, button(w["pdf"])), f"{name} : liste de tâches dans le PDF")
        button(w["keep"]).click()
        page.get_by_text(w["kept"]).wait_for()
        check("Deux" in stored() and "secrète" not in stored(), f"{name} : rituel gardé, pas la liste de tâches")
        button(w["home"]).click()

        # Jour : essai gardé, note du lendemain, bilan après une semaine
        button(w["day"]).click()
        info = page.locator("[data-substances]")
        check(page.locator("[data-changement]").count() == 6 and info.count() == 1 and info.get_by_role("button").count() == 0, f"{name} : alcool et cannabis en information, pas en essai")
        links = info.locator("a").evaluate_all("l => l.map((a) => a.href)")
        check(links == ["https://www.alcool-info-service.fr/", "https://www.drogues-info-service.fr/"], f"{name} : services d'aide sous l'information alcool et cannabis {links}")
        for c in ("wake", "bed", "caffeine", "screens", "nap", "light"):
            page.locator(f"[data-changement={c}]").click()
            line = page.locator("main p", has_text=w["trial"]).inner_text()
            check(re.search(r"[«“]\s*(Je|I) ", line), f"{name} : essai dit par une action ({line})")
            if c != "light":
                button(w["other"]).click()
        check(button(w["addnote"]).count() == 0, f"{name} : pas de note du matin le premier jour")
        button(w["keep"]).click()
        page.get_by_text(w["kept"]).wait_for()
        page.clock.set_system_time("2026-12-29T09:00:00")
        visit("better-sleep/")
        button(w["ongoing"]).click()
        button(w["rested"]).click()
        button(w["addnote"]).click()
        page.get_by_text(w["today"]).wait_for()
        check('"rest":"rested"' in stored() and button(w["keepit"]).count() == 0, f"{name} : note du matin gardée")
        page.clock.set_system_time("2027-01-20T09:00:00")
        visit("better-sleep/")
        button(w["ongoing"]).click()
        check(button(w["addnote"]).count() == 0, f"{name} : plus de note après deux semaines")
        button(w["keepit"]).click()
        button(w["keepit"]).wait_for(state="detached")
        visit("better-sleep/")
        check(button(w["ongoing"]).count() == 0, f"{name} : essai terminé après le bilan")

        # Ancien essai « alcool et cannabis » déjà gardé : ni reprise proposée, ni « j'essaie »
        page.evaluate("""() => { const c = JSON.parse(localStorage.getItem('mbb-carnet'));
            c.carnet.entries.push({ id: 'ancien-essai', type: 'better-sleep', created: '2027-01-19T09:00:00.000Z', updated: '2027-01-19T09:00:00.000Z',
                data: { kind: 'day', ritual: [], change: 'substances', start: '2027-01-19', mornings: [], review: '' } });
            localStorage.setItem('mbb-carnet', JSON.stringify(c)); }""")
        visit("notebook/")
        check(page.get_by_role("link", name=w["resume"], exact=True).count() == 0, f"{name} : ancien essai alcool et cannabis, pas à reprendre")
        visit("better-sleep/?carnet=ancien-essai")
        page.locator("[data-substances]").wait_for()
        page.evaluate("localStorage.setItem('mbb-country', 'US')")
        page.reload(wait_until="networkidle")
        check([a.get_attribute("href").rstrip("/").split("/")[-1] for a in page.locator("[data-substances] a").all()] == ["resources"], f"{name} : sans service connu dans le pays, lien vers la page d'aide")
        check(w["trial"] not in main.inner_text() and button(w["addnote"]).count() == 0, f"{name} : ancien essai alcool et cannabis montré comme une information")

        # Dans Mon PCC : utilisable, sans carnet
        for tool in ("small-activities", "better-sleep"):
            host = ctx.new_page()
            host.route(f"{ORIGIN}/cadre", lambda r: r.fulfill(content_type="text/html", body=f'<iframe style="width:380px;height:700px" src="{BASE}{lang}{tool}/"></iframe>'))
            host.goto(f"{ORIGIN}/cadre", wait_until="networkidle")
            frame = host.frames[1]
            before = stored()
            frame.locator("main .sektion button:visible").first.click()
            host.wait_for_timeout(300)
            check(frame.locator("[data-carnet]").count() == 0 and stored() == before, f"{name} : {tool} dans Mon PCC, sans carnet")
            host.close()
        check(not seen, f"{name} : sans erreur {seen}")
        ctx.close()

    # Thème : celui de l'appareil par défaut, sinon le choix des Réglages, dès l'ouverture de la page
    for scheme, lang, labels in (("light", "", ("Comme l'appareil", "Clair", "Sombre")), ("dark", "en/", ("Same as device", "Light", "Dark"))):
        name = f"thème /{lang} (appareil : {scheme})"
        ctx = browser.new_context(**phone, service_workers="block", color_scheme=scheme)
        page = ctx.new_page()
        seen = watch(page)
        other = "light" if scheme == "dark" else "dark"
        option = dict(zip(("system", "light", "dark"), labels))

        def shown(where=page):
            """Thème réellement affiché, d'après la couleur du titre."""
            r, g, b = map(int, re.findall(r"\d+", where.locator("h1:visible").first.evaluate("e => getComputedStyle(e).color"))[:3])
            return "dark" if r + g + b > 384 else "light"

        def pressed():
            return page.locator("[aria-labelledby=theme-title] [aria-pressed=true]").all_inner_texts()

        page.goto(f"{BASE}{lang}settings/", wait_until="networkidle")
        check(shown() == scheme and [t.strip() for t in pressed()] == [option["system"]], f"{name} : thème de l'appareil par défaut")
        page.emulate_media(color_scheme=other)
        page.wait_for_function("dark => document.documentElement.classList.contains('dark') === dark", arg=other == "dark")
        check(shown() == other, f"{name} : suit l'appareil quand il change")
        page.emulate_media(color_scheme=scheme)
        page.get_by_role("button", name=option[other], exact=True).click()
        check(shown() == other and [t.strip() for t in pressed()] == [option[other]], f"{name} : choix appliqué aussitôt")
        page.reload(wait_until="networkidle")
        check(shown() == other and [t.strip() for t in pressed()] == [option[other]], f"{name} : choix gardé")
        # Avant même que la page soit active : pas de flash de l'autre thème
        page.goto(f"{BASE}{lang}grounding/", wait_until="commit")
        page.locator("h1").first.wait_for()
        check(shown() == other, f"{name} : appliqué dès l'ouverture")
        page.emulate_media(media="print")
        check(shown() == "light", f"{name} : impression toujours claire")
        page.emulate_media(media="screen")
        # Dans Mon PCC : le thème de Mon PCC (nom du cadre), sinon celui de l'appareil, jamais le choix fait dans Ma boussole
        page.goto(f"{BASE}{lang}grounding/?integre=1", wait_until="networkidle")
        check(shown() == scheme, f"{name} : dans Mon PCC, thème de l'appareil")
        for frame_name, expected in (("theme-dark", "dark"), ("theme-light", "light"), ("", scheme)):
            host = ctx.new_page()
            host.route(f"{ORIGIN}/cadre", lambda r: r.fulfill(content_type="text/html", body=f'<iframe name="{frame_name}" src="{BASE}{lang}grounding/"></iframe>'))
            host.goto(f"{ORIGIN}/cadre", wait_until="networkidle")
            check(shown(host.frames[1]) == expected, f"{name} : dans Mon PCC, cadre « {frame_name} »")
            host.close()
        page.goto(f"{BASE}{lang}settings/", wait_until="networkidle")
        page.get_by_role("button", name=option["system"], exact=True).click()
        check(shown() == scheme and page.evaluate("localStorage.getItem('mbb-theme')") is None, f"{name} : retour au thème de l'appareil")
        check(not seen, f"{name} : sans erreur {seen}")
        ctx.close()

    # Respiration guidée : soupir cyclique (deux inspirations, puis une longue expiration), 25 fois en 5 minutes
    for lang, name, steps, done in (("", "Soupir cyclique", ["inspirer", "inspirer encore un peu", "expirer"], "Exercice Terminé"),
                                    ("en/", "Cyclic sighing", ["breathe in", "breathe in a little more", "breathe out"], "Exercise Complete")):
        ctx = browser.new_context(**phone, service_workers="block")
        page = ctx.new_page()
        seen = watch(page)
        sounds = []
        page.on("request", lambda r: sounds.append(r.url.split("/")[-1]) if r.url.endswith(".mp3") else None)
        page.clock.install()
        page.goto(f"{BASE}{lang}guided-breathing/", wait_until="networkidle")
        guide = page.locator("main p[aria-live=polite]")
        before = guide.count()
        page.get_by_role("button", name=name).first.click()
        check(before == 0 and guide.count() == 1, f"soupir cyclique /{lang} : consigne affichée avec ce rythme seulement")
        page.locator("main").get_by_role("checkbox").check()
        page.get_by_role("button", name=name).last.click()
        text = page.locator("main .text-2xl.font-light")
        text.wait_for()
        shown = []
        for wait in (3000, 2000, 7000):
            shown.append(text.inner_text())
            page.clock.fast_forward(wait)
        check(shown == steps, f"soupir cyclique /{lang} : les trois temps {shown}")
        page.wait_for_timeout(200)
        check({"sigh-in.mp3", "sigh-in-more.mp3", "sigh-out.mp3"} <= set(sounds), f"soupir cyclique /{lang} : un son par temps {sorted(set(sounds))}")
        for wait in (3000, 2000, 7000) * 23:
            page.clock.fast_forward(wait)
        still = page.get_by_text(done, exact=True).count() == 0
        for wait in (3000, 2000, 7000):
            page.clock.fast_forward(wait)
        check(still and page.get_by_text(done, exact=True).count() == 1 and not seen, f"soupir cyclique /{lang} : 25 cycles, puis fin, sans erreur {seen}")
        ctx.close()

    # Respiration guidée : chaque rythme a ses sons
    ctx = browser.new_context(**phone, service_workers="block")
    page = ctx.new_page()
    seen = watch(page)
    sounds = set()
    page.on("response", lambda r: sounds.add(r.url.split("/")[-1]) if r.url.endswith(".mp3") and r.ok else None)
    page.clock.install()
    for name, steps, expected in (("Cohérence cardiaque", (5000,), {"5-5-in.mp3", "5-5-out.mp3"}), ("Respiration Carrée", (4000, 4000), {"4-4-4-4-in-rest.mp3", "4-4-4-4-out-rest.mp3"}),
                                  ("Technique 4-7-8", (4000, 7000), {"4-7-8-in-rest.mp3", "4-7-8-out.mp3"}), ("Énergisant 4-4-6", (4000, 4000), {"4-4-6-in-rest.mp3", "4-4-6-out.mp3"}),
                                  ("Réinitialisation Rapide", (3000, 3000), {"3-3-3-in-rest.mp3", "3-3-3-out.mp3"})):
        page.goto(f"{BASE}guided-breathing/", wait_until="networkidle")
        sounds.clear()
        page.get_by_role("button", name=name).first.click()
        page.locator("main").get_by_role("checkbox").check()
        page.get_by_role("button", name=name).last.click()
        page.locator("main .text-2xl.font-light").wait_for()
        for wait in steps:
            page.clock.fast_forward(wait)
        page.wait_for_timeout(300)
        check(sounds == expected, f"respiration guidée : sons de « {name} » {sorted(sounds)}")
    check(not seen, f"respiration guidée : sons sans erreur {seen}")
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
                    for (const f of ['peaceful-visualization/fr/cozyRainyCabin/01.mp3', 'peaceful-visualization/fr/cozyRainyCabin/p01.mp3', 'peaceful-visualization/fr/mountainPeakSunrise/p06.mp3', 'body-scan/fr/elise/p02.mp3', 'body-scan/fr/elise/p02-2.mp3', 'nature-sounds/waves.mp3'])
                        await cache.put(`${base}audios/${f}`, new Response('x'));
                }""", BASE)
                page.reload(wait_until="networkidle")
                left = page.evaluate("async () => (await (await caches.open('mbb-audios')).keys()).map((r) => r.url.split('/').pop()).sort()")
                check(left == ["p01.mp3", "p02-2.mp3", "waves.mp3"], f"{label} : anciens sons effacés ({left})")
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

    # Accueil : chaque outil dans une seule catégorie, boutons et suggestions
    now = {"breathing", "grounding", "guided-breathing", "body-scan", "progressive-muscle-relaxation", "stress-relief-bubbles",
           "stress-ball", "fidget-spinner", "peaceful-visualization", "nature-sounds", "sound-therapy"}
    later = {"leaves-on-stream", "self-compassion", "thought-labeling", "thought-record", "worry-time", "small-activities", "better-sleep"}
    slugs = "els => els.map(e => e.getAttribute('href').split('/').filter(Boolean).at(-1))"
    for lang in ("", "en/"):
        ctx = browser.new_context(**phone)
        page = ctx.new_page()
        seen = watch(page)
        page.goto(BASE + lang, wait_until="networkidle")
        for cat, expected in (("now", now), ("time", later)):
            found = page.locator(f"#{cat} a[aria-describedby]").evaluate_all(slugs)
            check(sorted(found) == sorted(expected), f"accueil /{lang} : outils de la catégorie « {cat} »")
        check(page.locator("#now a[href$='/resources'], #now a[href$='/resources/']").count() == 1, f"accueil /{lang} : numéros d'aide sous la première catégorie")
        page.click("#techniques nav a[href$='#time']")
        page.wait_for_timeout(1200)
        top = page.locator("#time-title").bounding_box()["y"]
        check(0 <= top < 300, f"accueil /{lang} : le bouton mène à la seconde catégorie")
        for tool, expected in (("body-scan", now), ("better-sleep", later)):
            page.goto(f"{BASE}{lang}{tool}/", wait_until="networkidle")
            found = page.locator("section.mbb-chrome a.group").evaluate_all(slugs)
            check(len(found) == 3 and set(found) <= expected, f"/{lang}{tool} : suggestions de la même catégorie")
        check(not seen, f"accueil /{lang} : sans erreur {seen[:2] or ''}")
        ctx.close()

    # 6. Hors connexion
    raw_keys = re.compile(r"\b(?!www\.)[a-z][A-Za-z]+\.[a-zA-Z]+\.[a-zA-Z0-9.]+\b")  # texte manquant : « grounding.exercise.title »
    exercises = ["breathing", "guided-breathing", "grounding", "thought-record", "self-compassion", "body-scan", "nature-sounds", "small-activities", "better-sleep", "notebook"]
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

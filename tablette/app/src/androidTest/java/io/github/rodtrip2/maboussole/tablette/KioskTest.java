package io.github.rodtrip2.maboussole.tablette;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.app.ActivityManager;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.SystemClock;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** À lancer sur une tablette où l'application est « propriétaire » (voir .github/workflows/tablette.yml). */
@RunWith(AndroidJUnit4.class)
public class KioskTest {
    private static final String PIN = "482915";
    private final Instrumentation inst = InstrumentationRegistry.getInstrumentation();
    private final Context context = inst.getTargetContext();
    private KioskActivity activity;

    @Before
    public void open() throws Exception {
        prefs("soignant").edit().clear().commit();
        new PinCode(prefs("soignant")).set(PIN);
        activity = (KioskActivity) inst.startActivitySync(new Intent(context, KioskActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        waitJs("!!(document.querySelector('#__nuxt')||{}).__vue_app__");
    }

    @After
    public void close() {
        inst.runOnMainSync(() -> {
            if (!activity.isDestroyed()) activity.leave();
        });
        SystemClock.sleep(1500);
    }

    @Test
    public void lePinNEstJamaisGardeEnClairEtLesEssaisSontLimites() {
        SharedPreferences p = prefs("essai");
        p.edit().clear().commit();
        PinCode pin = new PinCode(p);
        pin.set(PIN);
        assertFalse(p.getAll().toString().contains(PIN));
        long now = 1_000_000;
        assertTrue(pin.check(PIN, now));
        for (int i = 0; i < 5; i++) assertFalse(pin.check("111222", now));
        assertEquals(60_000, pin.waitMs(now));
        assertFalse("bon code refusé pendant l'attente", pin.check(PIN, now));
        assertFalse(pin.check("111222", now + 60_001));
        assertEquals(300_000, pin.waitMs(now + 60_001));
        assertTrue(pin.check(PIN, now + 400_000));
        assertEquals(0, pin.waitMs(now + 400_000));
        assertFalse(PinCode.isAcceptable("123456"));
        assertFalse(PinCode.isAcceptable("111111"));
        assertFalse(PinCode.isAcceptable("4829"));
        assertTrue(PinCode.isAcceptable(PIN));
    }

    @Test
    public void lesPlagesDeSonsSontBienCalculees() {
        assertNull(SiteFiles.parseRange(null, 100));
        assertArrayEquals(new long[] {0, 99}, SiteFiles.parseRange("bytes=0-", 100));
        assertArrayEquals(new long[] {10, 19}, SiteFiles.parseRange("bytes=10-19", 100));
        assertArrayEquals(new long[] {90, 99}, SiteFiles.parseRange("bytes=90-500", 100));
        assertNull(SiteFiles.parseRange("bytes=100-", 100));
    }

    @Test
    public void aucunAccesAInternet() throws Exception {
        PackageInfo info = context.getPackageManager()
                .getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS);
        String asked = info.requestedPermissions == null ? "" : String.join(",", info.requestedPermissions);
        assertFalse(asked, asked.contains("INTERNET"));
        js("window.__r='';fetch('https://example.com/').then(()=>__r='passé',()=>__r='bloqué')");
        waitJs("__r==='bloqué'");
        js("location.href='https://example.com/'");
        SystemClock.sleep(1500);
        assertEquals("\"" + SiteFiles.HOST + "\"", js("location.host"));
    }

    @Test
    public void lesPagesEtLesSonsFonctionnent() throws Exception {
        options(true, false);
        for (String page : new String[] {"grounding/", "guided-breathing/", "sound-therapy", "en/", "self-tests/phq-9/"}) {
            load(page);
            assertEquals(page, "false", js("/\\b(PDF|Imprimer|GitHub)\\b/.test(document.querySelector('main').innerText)"));
        }
        js("window.__a=new Audio('/audios/fidget-spinner/click.mp3');__a.muted=true;__a.oncanplaythrough=()=>window.__ok=1;__a.load()");
        waitJs("window.__ok===1&&__a.duration>0");
        js("__a.currentTime=__a.duration/2");
        waitJs("!__a.seeking&&__a.currentTime>0");
    }

    @Test
    public void questionnaireSansExportEtAvecRappelSoignant() throws Exception {
        options(true, false);
        passerLePhq9();
        assertEquals("true", js("/Parlez-en maintenant à un soignant/.test(document.body.innerText)"));
        assertEquals("false", js("/PDF|Imprimer/.test(document.querySelector('main').innerText)"));
        // Même appelée directement, l'application refuse le PDF
        js("MaBoussole.pdf('essai.pdf',btoa('essai'))");
        SystemClock.sleep(1000);
        assertEquals(0, new PdfFiles(context).count());
    }

    @Test
    public void questionnairesEtPdfRetiresParDefaut() throws Exception {
        assertEquals("false", js("/questionnaires?/i.test(document.body.innerText)"));
        load("self-tests/phq-9/");
        waitJs("location.pathname==='/'");
        // Activés en cours de route, puis retirés avec la séance
        options(true, true);
        waitJs("/questionnaires?/i.test(document.body.innerText)");
        inst.runOnMainSync(activity::eraseSession);
        waitJs("!!(document.querySelector('#__nuxt')||{}).__vue_app__");
        SystemClock.sleep(500);
        assertFalse(activity.questionnaires || activity.exports);
        assertEquals("false", js("/questionnaires?/i.test(document.body.innerText)"));
    }

    @Test
    public void pdfEtImpressionAvecAccordDuSoignant() throws Exception {
        PdfFiles pdfs = new PdfFiles(context);
        pdfs.deleteAll();
        options(true, true);
        passerLePhq9();
        js("[...document.querySelectorAll('main button')].find(b=>/PDF/.test(b.innerText)).click()");
        for (int i = 0; i < 60 && pdfs.count() == 0; i++) SystemClock.sleep(250);
        assertEquals(1, pdfs.count());
        inst.runOnMainSync(activity::closeDialog);
        js("[...document.querySelectorAll('main button')].find(b=>/Imprimer/.test(b.innerText)).click()");
        for (int i = 0; i < 40 && !top().contains("printspooler"); i++) SystemClock.sleep(250);
        assertTrue("écran d'impression : " + top(), top().contains("printspooler"));
        shell("input keyevent KEYCODE_BACK");
        for (int i = 0; i < 40 && !top().contains(context.getPackageName()); i++) SystemClock.sleep(250);
        assertTrue("retour à Ma boussole : " + top(), top().contains(context.getPackageName()));
        pdfs.deleteAll();
        assertEquals(0, pdfs.count());
    }

    private void options(boolean questionnaires, boolean exports) {
        inst.runOnMainSync(() -> activity.setOptions(questionnaires, exports));
        SystemClock.sleep(300);
    }

    private void passerLePhq9() throws Exception {
        load("self-tests/phq-9/");
        js("[...document.querySelectorAll('main button')].find(b=>/Commencer/.test(b.innerText)).click()");
        for (int i = 1; i <= 9; i++) {
            waitJs("document.body.innerText.includes('Question " + i + " sur 9')");
            js("document.querySelectorAll('[role=radio]')[1].click()");
            SystemClock.sleep(500);
        }
        js("if(!/votre score/i.test(document.body.innerText))document.querySelector('section .grid button').click()");
        waitJs("/votre score/i.test(document.body.innerText)");
    }

    @Test
    public void terminerEffaceTout() throws Exception {
        load("thought-record/");
        js("localStorage.setItem('trace','secret');document.cookie='trace=secret';"
                + "var t=document.querySelector('#tr-situation');t.value='secret';t.dispatchEvent(new Event('input'))");
        assertEquals("\"secret\"", js("localStorage.getItem('trace')"));
        inst.runOnMainSync(activity::eraseSession);
        waitJs("location.pathname==='/'&&!!(document.querySelector('#__nuxt')||{}).__vue_app__");
        assertEquals("null", js("localStorage.getItem('trace')"));
        assertEquals("\"\"", js("document.cookie"));
        inst.runOnMainSync(() -> assertFalse(activity.web.canGoBack()));
        load("thought-record/");
        assertEquals("\"\"", js("document.querySelector('#tr-situation').value"));
    }

    @Test
    public void verrouillageComplet() throws Exception {
        Lockdown lockdown = new Lockdown(context);
        assumeTrue("application non propriétaire", lockdown.isOwner());
        waitLock(ActivityManager.LOCK_TASK_MODE_LOCKED);
        // Ni l'accueil, ni les réglages ne permettent de sortir
        shell("input keyevent KEYCODE_HOME");
        shell("input keyevent KEYCODE_APP_SWITCH");
        shell("input keyevent KEYCODE_BACK");
        shell("am start -a android.settings.SETTINGS");
        SystemClock.sleep(2000);
        assertTrue(shell("dumpsys activity activities").contains("mLockTaskModeState=LOCKED"));
        assertTrue("Ma boussole reste au premier plan", top().contains(context.getPackageName()));
        assertNotNull(activity.getWindow());
        // Avec le code, on sort vraiment
        inst.runOnMainSync(activity::leave);
        waitLock(ActivityManager.LOCK_TASK_MODE_NONE);
        SystemClock.sleep(2000);
        assertFalse("retour à l'accueil normal", top().contains(context.getPackageName()));
    }

    /* ---------- outils ---------- */

    private SharedPreferences prefs(String name) {
        return context.getSharedPreferences(name, Context.MODE_PRIVATE);
    }

    private String top() throws Exception {
        for (String line : shell("dumpsys activity activities").split("\n")) {
            if (line.contains("topResumedActivity") || line.contains("mResumedActivity")) return line;
        }
        return "";
    }

    private String shell(String command) throws Exception {
        try (java.io.InputStream in = new android.os.ParcelFileDescriptor.AutoCloseInputStream(
                inst.getUiAutomation().executeShellCommand(command))) {
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
            return out.toString("UTF-8");
        }
    }

    private void waitLock(int mode) {
        ActivityManager am = context.getSystemService(ActivityManager.class);
        for (int i = 0; i < 40 && am.getLockTaskModeState() != mode; i++) SystemClock.sleep(250);
        assertEquals(mode, am.getLockTaskModeState());
    }

    private void load(String path) throws Exception {
        js("window.__vieille=1");
        inst.runOnMainSync(() -> activity.web.loadUrl(SiteFiles.HOME + path));
        waitJs("!window.__vieille&&!!(document.querySelector('#__nuxt')||{}).__vue_app__");
        SystemClock.sleep(500);
    }

    private String js(String code) throws Exception {
        AtomicReference<String> result = new AtomicReference<>();
        CountDownLatch done = new CountDownLatch(1);
        inst.runOnMainSync(() -> activity.web.evaluateJavascript(code, r -> {
            result.set(r);
            done.countDown();
        }));
        assertTrue("pas de réponse : " + code, done.await(20, TimeUnit.SECONDS));
        return result.get();
    }

    private void waitJs(String condition) throws Exception {
        for (int i = 0; i < 120; i++) {
            if ("true".equals(js(condition))) return;
            SystemClock.sleep(250);
        }
        throw new AssertionError("jamais vrai : " + condition + " sur " + js("location.href"));
    }
}

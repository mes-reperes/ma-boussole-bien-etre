package io.github.rodtrip2.maboussole.tablette;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.admin.DevicePolicyManager;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.graphics.Insets;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.print.PrintManager;
import android.text.InputType;
import android.util.Base64;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebStorage;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.function.Consumer;

/**
 * Seul écran de l'application : une barre (retour, accueil, « Terminer et effacer ») et le site.
 *
 * Accès soignant : 5 touches rapides sur le titre, puis le code. Il permet aussi d'activer les questionnaires,
 * les PDF et l'impression, pour la séance en cours seulement.
 * La séance est effacée : sur demande, après 30 minutes sans toucher l'écran, ou si l'écran
 * est resté éteint plus de 2 minutes.
 */
public class KioskActivity extends Activity {
    static final long IDLE_MS = 30 * 60_000;
    static final long SCREEN_OFF_MS = 2 * 60_000;
    static final long PRINT_MS = 10 * 60_000;
    private static final int MIN_WEBVIEW = 111;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable idleCheck = this::checkIdle;
    private SiteFiles files;
    private Lockdown lockdown;
    PinCode pin;
    private LinearLayout root;
    WebView web;
    private AlertDialog dialog;
    private long lastTouch;
    private long stoppedAt;
    private boolean used;
    private int taps;
    private long firstTap;
    boolean questionnaires;
    boolean exports;
    private PdfFiles pdfs;
    private long stopLimit;
    private long lastPin;
    private boolean homeAsked;
    private boolean codeAsked;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(null); // jamais de restauration d'une séance précédente
        files = new SiteFiles(getAssets());
        pdfs = new PdfFiles(this);
        lockdown = new Lockdown(this);
        pin = new PinCode(getSharedPreferences("soignant", MODE_PRIVATE));
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(getColor(R.color.barre));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            return v.onApplyWindowInsets(insets);
        });
        if (android.os.Build.VERSION.SDK_INT < 30) root.setFitsSystemWindows(true);
        root.addView(bar());
        setContentView(root);
        eraseSession();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pin.isSet()) applyLock();
        else if (dialog == null || !dialog.isShowing()) firstSetup();
        wake();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (stoppedAt > 0 && SystemClock.elapsedRealtime() - stoppedAt > stopLimit) eraseSession();
        stoppedAt = 0;
        web.onResume();
    }

    @Override
    protected void onStop() {
        super.onStop();
        stoppedAt = SystemClock.elapsedRealtime();
        // Écran allumé : la personne est sans doute sur l'écran d'impression
        stopLimit = getSystemService(PowerManager.class).isInteractive() ? PRINT_MS : SCREEN_OFF_MS;
        web.onPause(); // coupe aussi les sons
        handler.removeCallbacks(idleCheck);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (dialog != null) dialog.dismiss();
        web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        if (event.getAction() == MotionEvent.ACTION_DOWN) {
            used = true;
            wake();
            repin();
        }
        return super.dispatchTouchEvent(event);
    }

    /* ---------- verrouillage ---------- */

    /** Verrouillage simple : si l'épingle a été retirée, on la redemande dès que l'écran est touché. */
    private void repin() {
        long now = SystemClock.elapsedRealtime();
        if (!pin.isSet() || lockdown.isOwner() || lockdown.isPinned() || now - lastPin < 10_000) return;
        lastPin = now;
        lockdown.pin(this);
    }

    private void applyLock() {
        // Pas de capture d'écran : elle resterait sur la tablette
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if (lockdown.isOwner()) {
            lockdown.lock(this);
            return;
        }
        // Verrouillage simple. Chaque question n'est posée qu'une fois par ouverture.
        SharedPreferences prefs = getSharedPreferences("reglages", MODE_PRIVATE);
        if (lockdown.isSeparateUser() && !lockdown.hasAndroidCode()) {
            // Utilisateur Android réservé à Ma boussole, volontairement sans code : on ne le rappelle qu'une fois
            if (!prefs.getBoolean("utilisateur_sans_code", false)) {
                prefs.edit().putBoolean("utilisateur_sans_code", true).apply();
                show(new AlertDialog.Builder(this)
                        .setTitle("Utilisateur sans code")
                        .setMessage("Un geste d'Android peut retirer l'épingle : on accède alors aux autres "
                                + "applications de cet utilisateur.\n\nVérifiez que :\n• les autres utilisateurs de la "
                                + "tablette ont un code ;\n• cet utilisateur n'a aucun compte ;\n• les applications "
                                + "inutiles y sont désactivées (navigateur, appareil photo, boutique…).")
                        .setCancelable(false)
                        .setPositiveButton("C'est fait", (d, w) -> handler.post(this::applyLock)));
                return;
            }
        } else if (!codeAsked && !lockdown.hasAndroidCode()) {
            codeAsked = true;
            show(new AlertDialog.Builder(this)
                    .setTitle("Protéger la tablette")
                    .setMessage("Cette tablette n'a pas de code de déverrouillage Android. Sans lui, on peut sortir "
                            + "de Ma boussole par un simple geste.\n\nChoisissez un code différent du code soignant, "
                            + "et ne le donnez pas aux patients.")
                    .setCancelable(false)
                    .setPositiveButton("Choisir un code Android", (d, w) ->
                            startActivity(new Intent(DevicePolicyManager.ACTION_SET_NEW_PASSWORD)))
                    .setNegativeButton("Continuer sans", (d, w) -> handler.post(this::applyLock)));
            return;
        }
        if (dialog != null && dialog.isShowing()) return;
        if (!homeAsked) {
            homeAsked = true;
            Intent ask = lockdown.askToBeHome();
            if (ask != null) {
                startActivityForResult(ask, 1); // la suite reprend dans onResume
                return;
            }
        }
        lastPin = SystemClock.elapsedRealtime();
        lockdown.pin(this);
    }

    /* ---------- séance ---------- */

    /** L'écran reste allumé pendant un exercice ; après 30 minutes sans toucher, on efface et il peut s'éteindre. */
    private void wake() {
        lastTouch = SystemClock.elapsedRealtime();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        handler.removeCallbacks(idleCheck);
        handler.postDelayed(idleCheck, IDLE_MS);
    }

    void checkIdle() {
        if (dialog != null && pin.isSet()) dialog.dismiss();
        if (used) eraseSession();
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /** Efface tout ce que la personne a pu saisir ou régler, et revient à l'accueil. */
    @SuppressLint("SetJavaScriptEnabled")
    void eraseSession() {
        if (web != null) {
            web.stopLoading();
            web.clearHistory();
            web.clearCache(true);
            root.removeView(web);
            web.destroy();
            web = null;
        }
        WebStorage.getInstance().deleteAllData();
        CookieManager.getInstance().removeAllCookies(null);
        getSystemService(ClipboardManager.class).clearPrimaryClip();
        setOptions(false, false); // options du soignant : valables pour une seule séance

        web = new PrivateWebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // enchaînement des narrations
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportMultipleWindows(false);
        web.setSaveEnabled(false);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        // Pas de menu « Partager / Rechercher » sur appui long
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return files.respond(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !SiteFiles.isSite(request.getUrl()); // true = lien ignoré
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == web) eraseSession();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "MaBoussole");
        root.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));
        web.loadUrl(SiteFiles.HOME);
        used = false;
    }

    /** Active ou retire les questionnaires et les PDF, sans effacer ce qui est en cours. */
    void setOptions(boolean questionnaires, boolean exports) {
        this.questionnaires = questionnaires;
        this.exports = exports;
        files.options = "window.__tablette={questionnaires:" + questionnaires + ",exports:" + exports + "};"
                + "window.dispatchEvent(new Event('tablette-options'));";
        lockdown.allowPrinting(exports);
        if (web != null) web.evaluateJavascript(files.options, null);
    }

    /** Appelé par la page (utils/tabletteBridge.js). Sans effet si le soignant n'a pas activé les PDF. */
    private final class Bridge {
        @JavascriptInterface
        public void pdf(String name, String base64) {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            handler.post(() -> {
                if (!exports) return;
                try {
                    pdfs.save(name, data);
                    message("PDF enregistré", "Il est sur la tablette. Demandez à un soignant de le récupérer.");
                } catch (IOException | RuntimeException e) {
                    message("PDF non enregistré", "Prévenez un soignant.");
                }
            });
        }

        @JavascriptInterface
        public void print() {
            handler.post(() -> {
                if (!exports) return;
                try {
                    getSystemService(PrintManager.class).print("Ma boussole",
                            web.createPrintDocumentAdapter("Ma boussole"), null);
                } catch (RuntimeException e) {
                    message("Impression impossible", "Prévenez un soignant.");
                }
            });
        }
    }

    /** Le clavier ne retient pas les mots saisis. */
    private static final class PrivateWebView extends WebView {
        PrivateWebView(Context context) {
            super(context);
        }

        @Override
        public InputConnection onCreateInputConnection(EditorInfo info) {
            InputConnection c = super.onCreateInputConnection(info);
            info.imeOptions |= EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;
            return c;
        }
    }

    /* ---------- barre ---------- */

    private View bar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        int p = dp(8);
        bar.setPadding(p, p / 2, p, p / 2);
        bar.addView(barButton("‹ Retour", v -> onBackPressed()));
        bar.addView(barButton("Accueil", v -> web.loadUrl(SiteFiles.HOME)));
        TextView title = new TextView(this);
        title.setText("Ma boussole");
        title.setTextColor(0xFFFFFFFF);
        title.setTextSize(18);
        title.setGravity(Gravity.CENTER);
        title.setMinHeight(dp(48));
        title.setOnClickListener(v -> staffTap());
        bar.addView(title, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        bar.addView(barButton("Terminer et effacer", v -> show(new AlertDialog.Builder(this)
                .setTitle("Terminer ?")
                .setMessage("Ce que vous avez écrit et vos réponses seront effacés.")
                .setPositiveButton("Terminer et effacer", (d, w) -> eraseSession())
                .setNegativeButton("Continuer", null))));
        return bar;
    }

    private Button barButton(String text, View.OnClickListener action) {
        Button b = new Button(this, null, android.R.attr.borderlessButtonStyle);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(0xFFFFFFFF);
        b.setTextSize(16);
        b.setMinHeight(dp(48));
        b.setOnClickListener(action);
        return b;
    }

    /* ---------- accès soignant ---------- */

    private void staffTap() {
        long now = SystemClock.elapsedRealtime();
        if (now - firstTap > 5000) {
            firstTap = now;
            taps = 0;
        }
        if (++taps < 5) return;
        taps = 0;
        long wait = pin.waitMs(System.currentTimeMillis());
        if (wait > 0) {
            message("Trop d'essais", "Réessayez dans " + (wait / 60_000 + 1) + " minute(s).");
            return;
        }
        askPin("Accès soignant", "Code soignant", code -> {
            if (pin.check(code, System.currentTimeMillis())) staffMenu();
            else message("Code incorrect", "La tablette reste verrouillée.");
        }, true);
    }

    void staffMenu() {
        int saved = pdfs.count();
        List<String> items = new ArrayList<>(Arrays.asList(
                questionnaires ? "✓ Questionnaires activés – retirer" : "Activer les questionnaires pour cette séance",
                exports ? "✓ PDF et impression activés – retirer" : "Activer les PDF et l'impression pour cette séance",
                saved == 0 ? "Aucun PDF gardé sur la tablette" : "Effacer les PDF gardés sur la tablette (" + saved + ")",
                "Quitter Ma boussole et déverrouiller",
                "Changer le code"));
        if (lockdown.isOwner()) items.add("Retirer le verrouillage complet");
        String state = lockdown.level();
        show(new AlertDialog.Builder(this)
                .setTitle("Soignant – version " + version() + ", " + state)
                .setItems(items.toArray(new String[0]), (d, i) -> {
                    if (i == 0) setOptions(!questionnaires, exports);
                    else if (i == 1) setOptions(questionnaires, !exports);
                    else if (i == 2) {
                        if (saved > 0) {
                            show(new AlertDialog.Builder(this)
                                    .setTitle("Effacer " + saved + " PDF ?")
                                    .setMessage("Vérifiez qu'ils ont été récupérés. Ils sont dans Téléchargements › Ma boussole.")
                                    .setPositiveButton("Effacer", (d2, w) -> pdfs.deleteAll())
                                    .setNegativeButton("Annuler", null));
                        }
                    } else if (i == 3) leave();
                    else if (i == 4) choosePin(true);
                    else show(new AlertDialog.Builder(this)
                                .setTitle("Retirer le verrouillage complet ?")
                                .setMessage("Ma boussole ne pourra plus verrouiller la tablette. Pour la verrouiller à "
                                        + "nouveau de façon complète, il faudra un ordinateur.")
                                .setPositiveButton("Retirer", (d2, w) -> {
                                    lockdown.release(this);
                                    leave();
                                })
                                .setNegativeButton("Annuler", null));
                })
                .setNegativeButton("Fermer", null));
        // Oublié ouvert, le menu se referme seul
        AlertDialog menu = dialog;
        handler.postDelayed(menu::dismiss, 60_000);
    }

    /** Déverrouille et revient à l'accueil normal d'Android. Rouvrir Ma boussole reverrouille la tablette. */
    void leave() {
        eraseSession();
        lockdown.unlock(this);
        startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finishAndRemoveTask();
    }

    private void firstSetup() {
        StringBuilder m = new StringBuilder("Avant de confier la tablette, choisissez un code soignant. "
                + "Il sera demandé pour sortir de Ma boussole.\n");
        if (!lockdown.isOwner()) {
            m.append("\nVerrouillage simple : rien n'est effacé sur la tablette, mais la protection est moins forte. "
                    + "Pour un verrouillage complet, suivez le guide d'installation avant de continuer.\n");
        }
        if (webViewVersion() < MIN_WEBVIEW) {
            m.append("\n⚠ « Android System WebView » est trop ancien (version ").append(webViewVersion())
                    .append(") : mettez-le à jour depuis le Play Store, sinon les exercices ne marcheront pas.\n");
        }
        AlertDialog.Builder b = new AlertDialog.Builder(this)
                .setTitle("Installation")
                .setMessage(m)
                .setCancelable(false)
                .setPositiveButton("Choisir le code", (d, w) -> choosePin(false));
        show(b);
    }

    private void choosePin(boolean cancelable) {
        askPin("Nouveau code", PinCode.MIN_LENGTH + " à 12 chiffres", first -> {
            if (!PinCode.isAcceptable(first)) {
                retry("Code trop simple", "Il faut 6 à 12 chiffres, sans suite (123456) ni répétition.", cancelable);
                return;
            }
            askPin("Confirmez le code", "Le même code", second -> {
                if (!first.equals(second)) {
                    retry("Codes différents", "Les deux saisies ne correspondent pas.", cancelable);
                    return;
                }
                pin.set(first);
                show(new AlertDialog.Builder(this).setTitle("Code enregistré").setMessage("Pour accéder au menu soignant : touchez 5 fois de suite le titre "
                        + "« Ma boussole », puis tapez le code.\n\nNotez-le en lieu sûr."
                        + (lockdown.isOwner() ? " En cas d'oubli, il faut réinitialiser la tablette." : ""))
                        .setCancelable(false)
                        .setPositiveButton("OK", (d, w) -> handler.post(this::applyLock)));
            }, cancelable);
        }, cancelable);
    }

    private void retry(String title, String text, boolean cancelable) {
        show(new AlertDialog.Builder(this).setTitle(title).setMessage(text).setCancelable(cancelable)
                .setPositiveButton("Recommencer", (d, w) -> choosePin(cancelable)));
    }

    private void askPin(String title, String hint, Consumer<String> done, boolean cancelable) {
        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        input.setHint(hint);
        input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        LinearLayout box = new LinearLayout(this);
        box.setPadding(dp(24), dp(8), dp(24), 0);
        box.addView(input, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT));
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle(title).setView(box).setCancelable(cancelable)
                .setPositiveButton("Valider", (d, w) -> done.accept(input.getText().toString()));
        if (cancelable) b.setNegativeButton("Annuler", null);
        show(b);
        input.requestFocus();
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
    }

    private void message(String title, String text) {
        show(new AlertDialog.Builder(this).setTitle(title).setMessage(text).setPositiveButton("OK", null));
    }

    void closeDialog() {
        if (dialog != null) dialog.dismiss();
    }

    private void show(AlertDialog.Builder builder) {
        dialog = builder.show();
    }

    /* ---------- divers ---------- */

    private String version() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (android.content.pm.PackageManager.NameNotFoundException e) {
            return "?";
        }
    }

    private static int webViewVersion() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        try {
            return p == null ? 0 : Integer.parseInt(p.versionName.split("\\.")[0]);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}

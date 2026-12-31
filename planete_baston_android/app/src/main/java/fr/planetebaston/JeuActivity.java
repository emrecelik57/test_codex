package fr.planetebaston;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

/** Affiche le jeu embarqué en plein écran. Tout le jeu vit dans le dossier planete_baston. */
public class JeuActivity extends Activity {
    private static final String ACCUEIL = "file:///android_asset/index.html";
    private WebView vue;
    private PontBoutique pont;
    private Achats achats;
    private int gauche, droite;
    private long dernierArret;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        // 60 images/s suffisent et chauffent moins que 120 : l'image reste nette plus longtemps.
        p.preferredRefreshRate = 60f;
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(p);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Depuis Android 13, le geste Retour passe par ce rappel ; onBackPressed ne sert plus qu'aux versions d'avant.
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::retour);
        pont = new PontBoutique(json -> js("window.boutiqueMaj&&boutiqueMaj(" + json + ")"));
        achats = new Achats(this, pont);
        pont.brancher(achats);
        ouvrir();
    }

    private void ouvrir() {
        vue = new WebView(this);
        vue.setBackgroundColor(Color.rgb(10, 23, 72));
        vue.setOverScrollMode(View.OVER_SCROLL_NEVER);
        vue.setVerticalScrollBarEnabled(false);
        vue.setHorizontalScrollBarEnabled(false);
        // Un appui long sert à tirer, pas à sélectionner du texte.
        vue.setOnLongClickListener(v -> true);
        vue.setHapticFeedbackEnabled(false);
        WebSettings r = vue.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setMediaPlaybackRequiresUserGesture(false);
        r.setSupportZoom(false);
        r.setTextZoom(100);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        vue.addJavascriptInterface(pont, "PontBoutique");
        vue.setWebViewClient(new WebViewClient() {
            // Seule la page du jeu a accès au pont de la boutique : aucune autre page ne s'ouvre ici.
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return true; }

            @Override
            public void onPageFinished(WebView v, String url) { placerBords(); }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Android a repris la mémoire du jeu : on le relance, la progression est sauvegardée.
                v.destroy();
                vue = null;
                long t = SystemClock.elapsedRealtime();
                if (dernierArret > 0 && t - dernierArret < 60000) {
                    Toast.makeText(JeuActivity.this, R.string.echec, Toast.LENGTH_LONG).show();
                    finish();
                } else {
                    dernierArret = t;
                    ouvrir();
                }
                return true;
            }
        });
        vue.setOnApplyWindowInsetsListener((v, i) -> {
            if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout c = i.getDisplayCutout();
                gauche = c == null ? 0 : c.getSafeInsetLeft();
                droite = c == null ? 0 : c.getSafeInsetRight();
                placerBords();
            }
            return i;
        });
        setContentView(vue);
        pleinEcran();
        vue.loadUrl(ACCUEIL);
    }

    /** Décale l'interface pour que la caméra du téléphone ne cache rien. */
    private void placerBords() {
        float d = getResources().getDisplayMetrics().density;
        js("document.documentElement.style.setProperty('--eg','" + Math.round(gauche / d) + "px');"
                + "document.documentElement.style.setProperty('--ed','" + Math.round(droite / d) + "px')");
    }

    private void js(String code) { if (vue != null) vue.evaluateJavascript(code, null); }

    @SuppressWarnings("deprecation")
    private void pleinEcran() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.hide(WindowInsets.Type.systemBars());
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean actif) {
        super.onWindowFocusChanged(actif);
        if (actif) pleinEcran();
    }

    @Override
    protected void onPause() {
        js("if(typeof JEU!=='undefined'){JEU.pause();Son.couper(true)}");
        if (vue != null) vue.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (vue != null) vue.onResume();
        achats.reprise();
        js("if(typeof JEU!=='undefined'&&JEU.etat!=='pause')Son.couper(false)");
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { retour(); }

    /** Retour : ferme la fenêtre ouverte, met en pause ou reprend ; depuis le menu, quitte le jeu. */
    private void retour() {
        if (vue == null) { finish(); return; }
        vue.evaluateJavascript("typeof JEU==='undefined'||JEU.retourArriere()", e -> { if ("true".equals(e)) moveTaskToBack(true); });
    }

    @Override
    protected void onDestroy() {
        if (vue != null) { vue.destroy(); vue = null; }
        achats.fermer();
        super.onDestroy();
    }
}

package fr.planetebaston;

import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collection;
import java.util.Map;

/** Ce que le jeu voit de la boutique. Le vrai travail est dans Achats, différent selon la version (play ou essai). */
final class PontBoutique {
    /** Un produit par skin, à créer sous le même nom dans la Play Console : skin_kitsune, skin_dragon, etc. */
    static final String[] SKINS = {"kitsune", "dragon", "shogun", "empress", "reaper", "solaire", "loup", "dj", "kraken", "panda"};
    private static final String PREFIXE = "skin_";

    interface Sortie { void envoyer(String json); }

    private final Sortie sortie;
    private volatile String dernier = "{}";
    private Achats achats;

    PontBoutique(Sortie s) { sortie = s; }

    void brancher(Achats a) { achats = a; }

    static String produit(String skin) { return PREFIXE + skin; }

    static String skin(String produit) { return produit.startsWith(PREFIXE) ? produit.substring(PREFIXE.length()) : ""; }

    private static boolean connu(String id) {
        for (String s : SKINS) if (s.equals(id)) return true;
        return false;
    }

    /** possedes vaut null tant que la boutique n'a pas répondu : le jeu garde alors sa propre liste. */
    void publier(boolean pret, boolean essai, Map<String, String> prix, Collection<String> possedes, Collection<String> attente, boolean achat, String message) {
        try {
            JSONObject o = new JSONObject().put("pret", pret).put("essai", essai).put("prix", new JSONObject(prix));
            if (possedes != null) o.put("possedes", new JSONArray(possedes)).put("attente", new JSONArray(attente));
            dernier = o.toString();
            if (achat) o.put("achat", true);
            if (message != null) o.put("message", message);
            sortie.envoyer(o.toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    @JavascriptInterface
    public String etat() { return dernier; }

    @JavascriptInterface
    public void acheter(String id) { if (connu(id) && achats != null) achats.acheter(id); }

    @JavascriptInterface
    public void restaurer() { if (achats != null) achats.restaurer(true); }
}

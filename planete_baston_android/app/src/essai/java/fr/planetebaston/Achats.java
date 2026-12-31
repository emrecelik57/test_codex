package fr.planetebaston;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;

import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Version d'essai, à installer hors du Play Store : les achats sont simulés et rien n'est débité. */
final class Achats {
    private final Activity activite;
    private final PontBoutique pont;
    private final SharedPreferences memoire;
    private final Map<String, String> prix = new HashMap<>();

    Achats(Activity a, PontBoutique p) {
        activite = a;
        pont = p;
        memoire = a.getSharedPreferences("achats_simules", Context.MODE_PRIVATE);
        for (String s : PontBoutique.SKINS) prix.put(s, "5,00 €");
        publier(false, null);
    }

    private Set<String> possedes() { return new HashSet<>(memoire.getStringSet("skins", Collections.emptySet())); }

    private void publier(boolean achat, String message) { pont.publier(true, true, prix, possedes(), Collections.emptySet(), achat, message); }

    void acheter(String skin) {
        activite.runOnUiThread(() -> new AlertDialog.Builder(activite).setTitle("Achat simulé")
                .setMessage("C’est la version de test : rien ne sera débité. Dans la version du Play Store, la fenêtre de paiement de Google s’ouvrira ici.")
                .setPositiveButton("Simuler l’achat", (d, w) -> {
                    Set<String> l = possedes();
                    l.add(skin);
                    memoire.edit().putStringSet("skins", l).apply();
                    publier(true, null);
                })
                .setNegativeButton("Annuler", null).show());
    }

    void restaurer(boolean demande) { activite.runOnUiThread(() -> publier(false, demande ? "Achats simulés retrouvés : " + possedes().size() : null)); }

    void reprise() { }

    void fermer() { }
}

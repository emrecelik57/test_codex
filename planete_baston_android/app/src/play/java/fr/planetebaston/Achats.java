package fr.planetebaston;

import android.app.Activity;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Version Play Store : les skins sont des achats uniques Google Play, liés au compte Google du joueur. */
final class Achats implements PurchasesUpdatedListener, BillingClientStateListener {
    private final Activity activite;
    private final PontBoutique pont;
    private final BillingClient client;
    private final Map<String, ProductDetails> produits = new HashMap<>();
    private final Map<String, String> prix = new HashMap<>();
    private Set<String> possedes, attente = new LinkedHashSet<>();
    private boolean connexion;

    Achats(Activity a, PontBoutique p) {
        activite = a;
        pont = p;
        client = BillingClient.newBuilder(a.getApplicationContext()).setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection().build();
        connecter();
    }

    private void connecter() {
        if (connexion || client.isReady()) return;
        connexion = true;
        client.startConnection(this);
    }

    @Override
    public void onBillingSetupFinished(BillingResult r) {
        activite.runOnUiThread(() -> {
            connexion = false;
            if (r.getResponseCode() == BillingResponseCode.OK) { chargerPrix(); restaurer(false); } else publier(false, null);
        });
    }

    @Override
    public void onBillingServiceDisconnected() { connexion = false; }

    private void publier(boolean achat, String message) {
        pont.publier(client.isReady() && !produits.isEmpty(), false, prix, possedes, attente, achat, message);
    }

    private void chargerPrix() {
        List<QueryProductDetailsParams.Product> l = new ArrayList<>();
        for (String s : PontBoutique.SKINS)
            l.add(QueryProductDetailsParams.Product.newBuilder().setProductId(PontBoutique.produit(s)).setProductType(BillingClient.ProductType.INAPP).build());
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(l).build(), (r, resultat) -> activite.runOnUiThread(() -> {
            if (r.getResponseCode() == BillingResponseCode.OK) for (ProductDetails d : resultat.getProductDetailsList()) {
                ProductDetails.OneTimePurchaseOfferDetails offre = d.getOneTimePurchaseOfferDetails();
                if (offre == null) continue;
                String s = PontBoutique.skin(d.getProductId());
                produits.put(s, d);
                prix.put(s, offre.getFormattedPrice());
            }
            publier(false, null);
        }));
    }

    /** Relit les achats du compte : utile après une réinstallation, un remboursement ou un paiement différé. */
    void restaurer(boolean demande) {
        activite.runOnUiThread(() -> {
            if (!client.isReady()) {
                connecter();
                if (demande) publier(false, "Google Play ne répond pas. Vérifie ta connexion");
                return;
            }
            if (produits.isEmpty()) chargerPrix();
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r, l) -> activite.runOnUiThread(() -> {
                if (r.getResponseCode() != BillingResponseCode.OK) {
                    if (demande) publier(false, "Google Play ne répond pas. Vérifie ta connexion");
                    return;
                }
                possedes = new LinkedHashSet<>();
                attente = new LinkedHashSet<>();
                ranger(l);
                publier(false, !demande ? null : possedes.isEmpty() ? "Aucun achat trouvé sur ce compte Google" : "Achats retrouvés : " + possedes.size());
            }));
        });
    }

    /** Range les achats payés et en attente. Google rembourse un achat qui n'est pas confirmé sous trois jours. */
    private boolean ranger(List<Purchase> l) {
        boolean neuf = false;
        for (Purchase p : l) for (Purchase.Product x : p.getProductsList()) {
            String s = PontBoutique.skin(x.getProductId());
            if (s.isEmpty()) continue;
            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                attente.remove(s);
                neuf |= possedes.add(s);
                if (!p.isAcknowledged()) client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> { });
            } else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) attente.add(s);
        }
        return neuf;
    }

    void acheter(String skin) {
        activite.runOnUiThread(() -> {
            ProductDetails d = produits.get(skin);
            if (d == null || !client.isReady()) {
                restaurer(false);
                publier(false, "Ce skin n’est pas disponible pour le moment");
                return;
            }
            BillingFlowParams.ProductDetailsParams p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build();
            BillingResult r = client.launchBillingFlow(activite, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(p)).build());
            if (r.getResponseCode() != BillingResponseCode.OK) onPurchasesUpdated(r, null);
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> l) {
        activite.runOnUiThread(() -> {
            int c = r.getResponseCode();
            if (c == BillingResponseCode.OK && l != null) {
                if (possedes == null) possedes = new LinkedHashSet<>();
                boolean neuf = ranger(l);
                publier(neuf, neuf ? null : "Paiement en attente. Le skin arrivera dès qu’il sera validé");
            } else if (c == BillingResponseCode.ITEM_ALREADY_OWNED) restaurer(true);
            else if (c != BillingResponseCode.USER_CANCELED) publier(false, "Le paiement n’a pas abouti. Tu n’as rien payé");
        });
    }

    void reprise() { if (client.isReady()) restaurer(false); else connecter(); }

    void fermer() { client.endConnection(); }
}

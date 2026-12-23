package com.jeroglificos834.app;

import android.content.Context;
import android.content.SharedPreferences;
import androidx.annotation.NonNull;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

/**
 * One purchase, made once, that removes the ads for good. Google Play keeps the receipt.
 * The last answer is also stored here, for when Google Play cannot be reached.
 * Everything below runs on the main thread.
 */
@CapacitorPlugin(name = "AdFree")
public class AdFreePlugin extends Plugin {

    static final String PRODUCT = "com.jeroglificos834.app.sinanuncios";

    private interface Then<T> {
        void accept(T value);
    }

    private BillingClient shop;
    private boolean connecting = false;
    private final List<Then<Boolean>> waiting = new ArrayList<>();
    private PluginCall buying;

    @Override
    public void load() {
        shop = BillingClient.newBuilder(getContext())
            .setListener((result, purchases) -> main(() -> bought(result, purchases)))
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
    }

    private void main(Runnable work) {
        getActivity().runOnUiThread(work);
    }

    private SharedPreferences store() {
        return getContext().getSharedPreferences("shop", Context.MODE_PRIVATE);
    }

    private boolean owned() {
        return store().getBoolean("owned", false);
    }

    /** Only what the page did not ask for is news. */
    private void remember(boolean now, boolean news) {
        if (now == owned()) return;
        store().edit().putBoolean("owned", now).apply();
        if (news) notifyListeners("change", new JSObject().put("owned", now), true);
    }

    /** Google Play can close the connection at any time, so every request checks it first. */
    private void connect(Then<Boolean> then) {
        if (shop.isReady()) {
            then.accept(true);
            return;
        }
        waiting.add(then);
        if (connecting) return;
        connecting = true;
        shop.startConnection(
            new BillingClientStateListener() {
                @Override
                public void onBillingSetupFinished(@NonNull BillingResult result) {
                    main(() -> settle(result.getResponseCode() == BillingResponseCode.OK));
                }

                @Override
                public void onBillingServiceDisconnected() {
                    main(() -> settle(false));
                }
            }
        );
    }

    private void settle(boolean ready) {
        connecting = false;
        List<Then<Boolean>> all = new ArrayList<>(waiting);
        waiting.clear();
        for (Then<Boolean> then : all) then.accept(ready);
    }

    /** Asks Google Play what the player owns. Answers false when it could not be asked. */
    private void check(boolean news, Then<Boolean> then) {
        connect(ready -> {
            if (!ready) {
                then.accept(false);
                return;
            }
            shop.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(),
                (result, purchases) ->
                    main(() -> {
                        boolean answered = result.getResponseCode() == BillingResponseCode.OK;
                        if (answered) remember(keep(purchases), news);
                        then.accept(answered);
                    })
            );
        });
    }

    /** Google gives the money back after three days unless the app confirms the purchase. */
    private boolean keep(List<Purchase> purchases) {
        boolean found = false;
        for (Purchase purchase : purchases) {
            if (!purchase.getProducts().contains(PRODUCT) || purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            found = true;
            if (!purchase.isAcknowledged()) {
                AcknowledgePurchaseParams receipt = AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(purchase.getPurchaseToken())
                    .build();
                // If this fails, the next check tries again.
                shop.acknowledgePurchase(receipt, result -> {});
            }
        }
        return found;
    }

    private void product(Then<ProductDetails> then) {
        connect(ready -> {
            if (!ready) {
                then.accept(null);
                return;
            }
            QueryProductDetailsParams query = QueryProductDetailsParams.newBuilder()
                .setProductList(
                    List.of(QueryProductDetailsParams.Product.newBuilder().setProductId(PRODUCT).setProductType(ProductType.INAPP).build())
                )
                .build();
            shop.queryProductDetailsAsync(query, (result, answer) ->
                main(() -> {
                    List<ProductDetails> found = answer.getProductDetailsList();
                    ProductDetails details = found.isEmpty() ? null : found.get(0);
                    then.accept(details == null || details.getOneTimePurchaseOfferDetails() == null ? null : details);
                })
            );
        });
    }

    /** A purchase can be approved, or refunded, while the game was out of sight. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (buying == null) check(true, answered -> {});
    }

    @Override
    protected void handleOnDestroy() {
        shop.endConnection();
    }

    @PluginMethod
    public void status(PluginCall call) {
        main(() -> check(false, answered -> call.resolve(new JSObject().put("owned", owned()))));
    }

    /** The price comes from Google Play, in the player's own currency. */
    @PluginMethod
    public void price(PluginCall call) {
        main(() ->
            product(details -> {
                if (details == null) call.reject("Product not available");
                else call.resolve(new JSObject().put("price", details.getOneTimePurchaseOfferDetails().getFormattedPrice()));
            })
        );
    }

    @PluginMethod
    public void buy(PluginCall call) {
        main(() ->
            product(details -> {
                if (details == null || buying != null) {
                    call.reject("Product not available");
                    return;
                }
                buying = call;
                BillingFlowParams flow = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(
                        List.of(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details).build())
                    )
                    .build();
                BillingResult opened = shop.launchBillingFlow(getActivity(), flow);
                if (opened.getResponseCode() != BillingResponseCode.OK) bought(opened, null);
            })
        );
    }

    private void bought(BillingResult result, List<Purchase> purchases) {
        PluginCall call = buying;
        buying = null;
        int code = result.getResponseCode();
        if (code == BillingResponseCode.ITEM_ALREADY_OWNED) {
            check(false, answered -> answer(call, owned() ? "owned" : null));
        } else if (code == BillingResponseCode.USER_CANCELED) {
            answer(call, "cancelled");
        } else if (code != BillingResponseCode.OK || purchases == null) {
            answer(call, null);
        } else if (keep(purchases)) {
            remember(true, call == null);
            answer(call, "owned");
        } else {
            answer(call, "pending");
        }
    }

    private void answer(PluginCall call, String outcome) {
        if (call == null) return;
        if (outcome == null) call.reject("The purchase could not be completed");
        else call.resolve(new JSObject().put("result", outcome));
    }

    @PluginMethod
    public void restore(PluginCall call) {
        main(() ->
            check(false, answered -> {
                if (answered) call.resolve(new JSObject().put("owned", owned()));
                else call.reject("Google Play is not available");
            })
        );
    }
}

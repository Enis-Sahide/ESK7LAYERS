package com.enissahide.esk7layers

import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ConsumeParams
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.ViewManager
import java.util.concurrent.ConcurrentHashMap

class PlayBillingModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), PurchasesUpdatedListener {

    override fun getName(): String = "PlayBillingModule"

    @Volatile
    private var billingClient: BillingClient? = null

    @Volatile
    private var pendingPurchasePromise: Promise? = null

    @Volatile
    private var pendingPurchaseProductType: String = BillingClient.ProductType.INAPP

    @Volatile
    private var pendingPurchaseSku: String = ""

    private val productDetailsCache = ConcurrentHashMap<String, ProductDetails>()

    private fun getOrCreateClient(): BillingClient {
        val existing = billingClient
        if (existing != null) return existing

        synchronized(this) {
            val again = billingClient
            if (again != null) return again

            val pendingParams = PendingPurchasesParams.newBuilder()
                .enableOneTimeProducts()
                .build()

            val created = BillingClient.newBuilder(reactApplicationContext)
                .setListener(this)
                .enablePendingPurchases(pendingParams)
                .build()

            billingClient = created
            return created
        }
    }

    private fun withConnectedClient(promise: Promise, action: (BillingClient) -> Unit) {
        val client = getOrCreateClient()
        if (client.isReady) {
            action(client)
            return
        }

        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(billingResult: BillingResult) {
                if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                    action(client)
                } else {
                    promise.reject(
                        "E_BILLING_UNAVAILABLE",
                        "Google Play Store bağlantısı kurulamadı (kod: ${billingResult.responseCode}): ${billingResult.debugMessage}"
                    )
                }
            }

            override fun onBillingServiceDisconnected() {
                // Sonraki çağrıda withConnectedClient otomatik yeniden bağlanır.
            }
        })
    }

    private fun purchaseToMap(purchase: Purchase): WritableMap {
        val map = Arguments.createMap()
        val productsArr = Arguments.createArray()
        for (p in purchase.products) {
            productsArr.pushString(p)
        }
        map.putArray("products", productsArr)
        map.putString("sku", purchase.products.firstOrNull() ?: "")
        map.putString("purchaseToken", purchase.purchaseToken)
        map.putString("orderId", purchase.orderId ?: "")
        map.putInt("purchaseState", purchase.purchaseState)
        map.putBoolean("isPurchased", purchase.purchaseState == Purchase.PurchaseState.PURCHASED)
        map.putBoolean("isPending", purchase.purchaseState == Purchase.PurchaseState.PENDING)
        map.putBoolean("isAcknowledged", purchase.isAcknowledged)
        map.putBoolean("isAutoRenewing", purchase.isAutoRenewing)
        return map
    }

    private fun emitPurchaseEvent(map: WritableMap) {
        try {
            if (reactApplicationContext.hasActiveReactInstance()) {
                reactApplicationContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("PlayBillingPurchaseUpdated", map)
            }
        } catch (_: Exception) {
            // ignore
        }
    }

    override fun onPurchasesUpdated(
        billingResult: BillingResult,
        purchases: MutableList<Purchase>?
    ) {
        val promise = pendingPurchasePromise
        pendingPurchasePromise = null

        when (billingResult.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                val first = purchases?.firstOrNull()
                if (first != null) {
                    emitPurchaseEvent(purchaseToMap(first))
                    promise?.resolve(purchaseToMap(first))
                } else {
                    promise?.reject("E_EMPTY_PURCHASE", "Satın alma tamamlandı ancak makbuz bilgisi alınamadı.")
                }
            }

            BillingClient.BillingResponseCode.USER_CANCELED -> {
                promise?.reject("E_USER_CANCELLED", "Satın alma işlemi iptal edildi.")
            }

            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> {
                // Ürün cihazda henüz consume/sync edilmemişse mevcut satın almayı çekip JS katmanına döndür
                val client = billingClient
                if (client != null && client.isReady && promise != null) {
                    val queryParams = QueryPurchasesParams.newBuilder()
                        .setProductType(pendingPurchaseProductType)
                        .build()
                    client.queryPurchasesAsync(queryParams) { qRes, list ->
                        val match = list.firstOrNull { it.products.contains(pendingPurchaseSku) }
                            ?: list.firstOrNull()
                        if (qRes.responseCode == BillingClient.BillingResponseCode.OK && match != null) {
                            promise.resolve(purchaseToMap(match))
                        } else {
                            promise.reject(
                                "E_ALREADY_OWNED",
                                "Bu ürüne zaten sahipsiniz. 'Satın Alımları Geri Yükle' butonunu kullanarak hesabınıza senkronize edebilirsiniz."
                            )
                        }
                    }
                } else {
                    promise?.reject(
                        "E_ALREADY_OWNED",
                        "Bu ürüne zaten sahipsiniz. Satın alımları senkronize etmeyi deneyin."
                    )
                }
            }

            else -> {
                promise?.reject(
                    "E_PURCHASE_FAILED_${billingResult.responseCode}",
                    "Google Play ödeme hatası (kod: ${billingResult.responseCode}): ${billingResult.debugMessage}"
                )
            }
        }
    }

    @ReactMethod
    fun queryProducts(skus: ReadableArray, productTypeRaw: String, promise: Promise) {
        val productType = if (productTypeRaw.lowercase() == "subs") {
            BillingClient.ProductType.SUBS
        } else {
            BillingClient.ProductType.INAPP
        }

        val productList = mutableListOf<QueryProductDetailsParams.Product>()
        for (i in 0 until skus.size()) {
            val sku = skus.getString(i)?.trim() ?: continue
            if (sku.isNotEmpty()) {
                productList.add(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(sku)
                        .setProductType(productType)
                        .build()
                )
            }
        }

        if (productList.isEmpty()) {
            promise.resolve(Arguments.createArray())
            return
        }

        withConnectedClient(promise) { client ->
            val params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build()

            client.queryProductDetailsAsync(params) { billingResult, queryResult ->
                if (billingResult.responseCode != BillingClient.BillingResponseCode.OK) {
                    promise.reject(
                        "E_QUERY_PRODUCTS",
                        "Ürün bilgileri Google Play'den alınamadı (${billingResult.responseCode}): ${billingResult.debugMessage}"
                    )
                    return@queryProductDetailsAsync
                }

                val detailsList = queryResult.productDetailsList
                val out = Arguments.createArray()
                for (pd in detailsList) {
                    productDetailsCache["${productType}:${pd.productId}"] = pd
                    val item = Arguments.createMap()
                    item.putString("sku", pd.productId)
                    item.putString("title", pd.title)
                    item.putString("name", pd.name)
                    item.putString("description", pd.description)
                    item.putString("productType", pd.productType)

                    if (productType == BillingClient.ProductType.SUBS) {
                        val offers = pd.subscriptionOfferDetails
                        val firstOffer = offers?.firstOrNull()
                        val pricingPhase = firstOffer?.pricingPhases?.pricingPhaseList?.lastOrNull()
                        item.putString("formattedPrice", pricingPhase?.formattedPrice ?: "")
                        item.putString("currency", pricingPhase?.priceCurrencyCode ?: "TRY")
                        item.putDouble("priceMicros", (pricingPhase?.priceAmountMicros ?: 0L).toDouble())
                        item.putString("offerToken", firstOffer?.offerToken ?: "")
                        item.putString("basePlanId", firstOffer?.basePlanId ?: "")
                    } else {
                        val offer = pd.oneTimePurchaseOfferDetailsList?.firstOrNull()
                            ?: pd.oneTimePurchaseOfferDetails
                        item.putString("formattedPrice", offer?.formattedPrice ?: "")
                        item.putString("currency", offer?.priceCurrencyCode ?: "TRY")
                        item.putDouble("priceMicros", (offer?.priceAmountMicros ?: 0L).toDouble())
                        item.putString("offerToken", offer?.offerToken ?: "")
                        item.putString("basePlanId", offer?.purchaseOptionId ?: "")
                    }
                    out.pushMap(item)
                }
                promise.resolve(out)
            }
        }
    }

    @ReactMethod
    fun purchaseProduct(
        skuRaw: String,
        productTypeRaw: String,
        oldPurchaseTokenRaw: String?,
        promise: Promise
    ) {
        val sku = skuRaw.trim()
        if (sku.isEmpty()) {
            promise.reject("E_INVALID_SKU", "Ürün kodu (SKU) boş olamaz.")
            return
        }

        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.reject("E_NO_ACTIVITY", "Ödeme penceresi açılamadı (aktif ekran bulunamadı).")
            return
        }

        val productType = if (productTypeRaw.lowercase() == "subs") {
            BillingClient.ProductType.SUBS
        } else {
            BillingClient.ProductType.INAPP
        }

        withConnectedClient(promise) { client ->
            val cacheKey = "${productType}:${sku}"
            val cachedPd = productDetailsCache[cacheKey]

            val launchWithDetails: (ProductDetails) -> Unit = launch@{ pd ->
                val pdParamsBuilder = BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(pd)

                if (productType == BillingClient.ProductType.SUBS) {
                    val offer = pd.subscriptionOfferDetails?.firstOrNull()
                    if (offer == null || offer.offerToken.isEmpty()) {
                        promise.reject(
                            "E_NO_SUB_OFFER",
                            "Bu abonelik paketi için Google Play üzerinde aktif bir temel plan (Base Plan) bulunamadı."
                        )
                        return@launch
                    }
                    pdParamsBuilder.setOfferToken(offer.offerToken)
                } else {
                    val inappOffer = pd.oneTimePurchaseOfferDetailsList?.firstOrNull()
                        ?: pd.oneTimePurchaseOfferDetails
                    val inappToken = inappOffer?.offerToken
                    if (!inappToken.isNullOrEmpty()) {
                        pdParamsBuilder.setOfferToken(inappToken)
                    }
                }

                val flowBuilder = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(listOf(pdParamsBuilder.build()))

                val oldToken = oldPurchaseTokenRaw?.trim() ?: ""
                if (productType == BillingClient.ProductType.SUBS && oldToken.isNotEmpty()) {
                    val updateParams = BillingFlowParams.SubscriptionUpdateParams.newBuilder()
                        .setOldPurchaseToken(oldToken)
                        .setSubscriptionReplacementMode(
                            BillingFlowParams.SubscriptionUpdateParams.ReplacementMode.CHARGE_FULL_PRICE
                        )
                        .build()
                    flowBuilder.setSubscriptionUpdateParams(updateParams)
                }

                pendingPurchasePromise?.reject("E_SUPERSEDED", "Yeni bir satın alma işlemi başlatıldı.")
                pendingPurchasePromise = promise
                pendingPurchaseProductType = productType
                pendingPurchaseSku = sku

                UiThreadUtil.runOnUiThread {
                    val launchResult = client.launchBillingFlow(activity, flowBuilder.build())
                    if (launchResult.responseCode != BillingClient.BillingResponseCode.OK) {
                        pendingPurchasePromise = null
                        promise.reject(
                            "E_LAUNCH_FLOW_${launchResult.responseCode}",
                            "Google Play ödeme ekranı başlatılamadı (${launchResult.responseCode}): ${launchResult.debugMessage}"
                        )
                    }
                }
            }

            if (cachedPd != null) {
                launchWithDetails(cachedPd)
            } else {
                val queryParams = QueryProductDetailsParams.newBuilder()
                    .setProductList(
                        listOf(
                            QueryProductDetailsParams.Product.newBuilder()
                                .setProductId(sku)
                                .setProductType(productType)
                                .build()
                        )
                    )
                    .build()

                client.queryProductDetailsAsync(queryParams) { res, queryResult ->
                    val found = queryResult.productDetailsList.firstOrNull()
                    if (res.responseCode == BillingClient.BillingResponseCode.OK && found != null) {
                        productDetailsCache[cacheKey] = found
                        launchWithDetails(found)
                    } else {
                        promise.reject(
                            "E_PRODUCT_NOT_FOUND",
                            "Bu paket henüz Google Play mağazasında aktif görünmüyor (SKU: $sku)."
                        )
                    }
                }
            }
        }
    }

    @ReactMethod
    fun getActivePurchases(productTypeRaw: String, promise: Promise) {
        val productType = if (productTypeRaw.lowercase() == "subs") {
            BillingClient.ProductType.SUBS
        } else {
            BillingClient.ProductType.INAPP
        }

        withConnectedClient(promise) { client ->
            val params = QueryPurchasesParams.newBuilder()
                .setProductType(productType)
                .build()

            client.queryPurchasesAsync(params) { billingResult, list ->
                if (billingResult.responseCode != BillingClient.BillingResponseCode.OK) {
                    promise.reject(
                        "E_QUERY_PURCHASES",
                        "Aktif satın alımlar okunamadı (${billingResult.responseCode}): ${billingResult.debugMessage}"
                    )
                    return@queryPurchasesAsync
                }

                val arr = Arguments.createArray()
                for (p in list) {
                    arr.pushMap(purchaseToMap(p))
                }
                promise.resolve(arr)
            }
        }
    }

    @ReactMethod
    fun consumePurchase(purchaseTokenRaw: String, promise: Promise) {
        val token = purchaseTokenRaw.trim()
        if (token.isEmpty()) {
            promise.resolve(false)
            return
        }

        withConnectedClient(promise) { client ->
            val params = ConsumeParams.newBuilder()
                .setPurchaseToken(token)
                .build()

            client.consumeAsync(params) { res, _ ->
                promise.resolve(res.responseCode == BillingClient.BillingResponseCode.OK)
            }
        }
    }

    @ReactMethod
    fun acknowledgePurchase(purchaseTokenRaw: String, promise: Promise) {
        val token = purchaseTokenRaw.trim()
        if (token.isEmpty()) {
            promise.resolve(false)
            return
        }

        withConnectedClient(promise) { client ->
            val params = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(token)
                .build()

            client.acknowledgePurchase(params) { res ->
                promise.resolve(res.responseCode == BillingClient.BillingResponseCode.OK)
            }
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // RN NativeEventEmitter uyumluluğu
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // RN NativeEventEmitter uyumluluğu
    }
}

class PlayBillingPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(PlayBillingModule(reactContext))

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}

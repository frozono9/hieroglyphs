import Capacitor
import StoreKit

/// One purchase, made once, that removes the ads for good. The App Store keeps the
/// receipt, so the purchase survives a new iPhone and works without a connection.
@objc(AdFreePlugin)
final class AdFreePlugin: CAPPlugin, CAPBridgedPlugin {
    static let productID = "com.jeroglificos834.app.sinanuncios"

    let identifier = "AdFreePlugin"
    let jsName = "AdFree"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "price", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    private var updates: Task<Void, Never>?

    /// Purchases can also arrive on their own: approved by a parent, made on
    /// another device, or refunded.
    override func load() {
        updates = Task { [weak self] in
            for await update in Transaction.updates {
                guard case .verified(let transaction) = update else { continue }
                let owned = await Self.owned()
                self?.notifyListeners("change", data: ["owned": owned], retainUntilConsumed: true)
                await transaction.finish()
            }
        }
    }

    deinit { updates?.cancel() }

    private static func owned() async -> Bool {
        for await entitlement in Transaction.currentEntitlements {
            if case .verified(let transaction) = entitlement,
               transaction.productID == productID, transaction.revocationDate == nil { return true }
        }
        return false
    }

    @objc func status(_ call: CAPPluginCall) {
        Task { call.resolve(["owned": await Self.owned()]) }
    }

    /// The price comes from the App Store, in the player's own currency.
    @objc func price(_ call: CAPPluginCall) {
        Task {
            guard let product = try? await Product.products(for: [Self.productID]).first else {
                return call.reject("Product not available")
            }
            call.resolve(["price": product.displayPrice])
        }
    }

    @objc func buy(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [Self.productID]).first else {
                    return call.reject("Product not available")
                }
                switch try await product.purchase() {
                case .success(.verified(let transaction)):
                    await transaction.finish()
                    call.resolve(["result": "owned"])
                case .success(.unverified):
                    call.reject("The purchase could not be verified")
                case .pending:
                    call.resolve(["result": "pending"])
                case .userCancelled:
                    call.resolve(["result": "cancelled"])
                @unknown default:
                    call.reject("Unknown result")
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    /// Asks the App Store again. It may ask the player to sign in.
    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do {
                try await AppStore.sync()
                call.resolve(["owned": await Self.owned()])
            } catch StoreKitError.userCancelled {
                call.resolve(["owned": await Self.owned(), "cancelled": true])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }
}

/// Apple's own window to rate the app. The system decides whether it is shown, and in
/// TestFlight it never is.
@objc(ReviewPlugin)
final class ReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ReviewPlugin"
    let jsName = "Review"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise)
    ]

    @objc func ask(_ call: CAPPluginCall) {
        Task { @MainActor [weak self] in
            if let scene = self?.bridge?.viewController?.view.window?.windowScene {
                AppStore.requestReview(in: scene)
            }
            call.resolve()
        }
    }
}

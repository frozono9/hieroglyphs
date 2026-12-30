import UIKit
import WebKit
import Capacitor

/// Sends a puzzle to somebody: a picture of its card, as drawn on the page, and a text
/// with the link to the App Store. iOS shows its own menu to choose where.
@objc(InvitePlugin)
final class InvitePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "InvitePlugin"
    let jsName = "Invite"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise)
    ]

    @objc func send(_ call: CAPPluginCall) {
        guard let text = call.getString("text"),
              let x = call.getDouble("x"), let y = call.getDouble("y"),
              let width = call.getDouble("width"), let height = call.getDouble("height") else {
            return call.reject("Missing card or text")
        }
        DispatchQueue.main.async { [weak self] in
            guard let web = self?.bridge?.webView else { return call.reject("No page") }
            let card = CGRect(x: x, y: y, width: width, height: height)
            let picture = WKSnapshotConfiguration()
            picture.rect = card
            web.takeSnapshot(with: picture) { image, _ in
                guard let screen = self?.bridge?.viewController, screen.presentedViewController == nil else {
                    return call.reject("Busy")
                }
                // Without a picture the text still goes.
                let items: [Any] = image.map { [$0, text] } ?? [text]
                let menu = UIActivityViewController(activityItems: items, applicationActivities: nil)
                // On iPad the menu points at the card.
                menu.popoverPresentationController?.sourceView = web
                menu.popoverPresentationController?.sourceRect = card
                menu.completionWithItemsHandler = { _, sent, _, _ in call.resolve(["sent": sent]) }
                screen.present(menu, animated: true)
            }
        }
    }
}

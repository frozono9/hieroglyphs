import UIKit
import WebKit
import Capacitor

/// WebKit puts a bar with arrows and a tick above the keyboard to move between
/// form fields. The game has a single field, so the bar only takes up space.
final class GameWebView: WKWebView {
    override var inputAccessoryView: UIView? { nil }
}

final class GameViewController: CAPBridgeViewController {
    override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        GameWebView(frame: frame, configuration: configuration)
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameStorePlugin())
        bridge?.registerPluginInstance(AdFreePlugin())
        bridge?.registerPluginInstance(ReviewPlugin())
        bridge?.registerPluginInstance(InvitePlugin())
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(keyboardWillMove), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        center.addObserver(self, selector: #selector(keyboardWillMove), name: UIResponder.keyboardWillHideNotification, object: nil)
    }

    /// The web page only hears about the keyboard once it has stopped moving.
    /// Tell it beforehand, so the answer boxes travel with the keyboard.
    @objc private func keyboardWillMove(_ note: Notification) {
        guard let web = webView, let window = web.window,
              let end = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
        let duration = note.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25
        var covered: CGFloat = 0
        if note.name != UIResponder.keyboardWillHideNotification {
            let frame = web.convert(window.convert(end, from: window.screen.coordinateSpace), from: window)
            // A floating or split keyboard on iPad leaves the bottom edge free.
            if frame.maxY >= web.bounds.maxY - 1 { covered = max(0, web.bounds.maxY - frame.minY) }
        }
        bridge?.triggerWindowJSEvent(eventName: "nativeKeyboard",
                                     data: "{\"height\": \(Int(covered.rounded())), \"duration\": \(Int(duration * 1000))}")
    }
}

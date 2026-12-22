import Foundation
import Capacitor
import WidgetKit

/// Keeps the saved games in the app's own files, where iOS never clears them and
/// the iPhone backup includes them. It also passes today's result to the widget.
@objc(GameStorePlugin)
final class GameStorePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GameStorePlugin"
    let jsName = "GameStore"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "daily", returnType: CAPPluginReturnPromise)
    ]
    private let queue = DispatchQueue(label: "game-store", qos: .userInitiated)
    private lazy var folder = FileManager.default
        .urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Partidas", isDirectory: true)

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(opened), name: .capacitorOpenURL, object: nil)
    }

    /// The widget opens jeroglificos://hoy. Kept until the page is ready to listen.
    @objc private func opened(_ note: Notification) {
        guard let url = (note.object as? [String: Any])?["url"] as? URL, url.scheme == "jeroglificos" else { return }
        notifyListeners("open", data: ["screen": url.host ?? ""], retainUntilConsumed: true)
    }

    @objc func load(_ call: CAPPluginCall) {
        queue.async { [folder] in
            var saves: [String: String] = [:]
            let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
            for file in files where file.pathExtension == "json" {
                guard let key = file.deletingPathExtension().lastPathComponent.removingPercentEncoding,
                      let text = try? String(contentsOf: file, encoding: .utf8) else { continue }
                saves[key] = text
            }
            call.resolve(["saves": saves])
        }
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), let value = call.getString("value"),
              let name = key.addingPercentEncoding(withAllowedCharacters: .alphanumerics) else {
            return call.reject("Missing key or value")
        }
        queue.async { [folder] in
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                try Data(value.utf8).write(to: folder.appendingPathComponent(name + ".json"), options: .atomic)
                call.resolve()
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func daily(_ call: CAPPluginCall) {
        guard let day = call.getString("day"), let status = call.getString("status") else {
            return call.reject("Missing day or status")
        }
        let state = DailyState(day: day, status: status, tries: call.getInt("tries") ?? 0,
                               streak: call.getInt("streak") ?? 0, lastWin: call.getString("lastWin"))
        if state != DailyState.load() {
            state.save()
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve()
    }
}

import Foundation
import Capacitor

/// Keeps the saved games in the app's own files, where iOS never clears them and
/// the iPhone backup includes them.
@objc(GameStorePlugin)
final class GameStorePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GameStorePlugin"
    let jsName = "GameStore"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)
    ]
    private let queue = DispatchQueue(label: "game-store", qos: .userInitiated)
    private lazy var folder = FileManager.default
        .urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Partidas", isDirectory: true)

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
}

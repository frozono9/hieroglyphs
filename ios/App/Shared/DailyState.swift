import Foundation

/// What the widget needs to know about the player. Never includes an answer.
struct DailyState: Codable, Equatable {
    static let group = "group.com.jeroglificos834.compartido"
    private static let key = "daily"

    /// Edition the result belongs to, as yyyy-MM-dd.
    var day: String
    /// playing, won or lost.
    var status: String
    var tries: Int
    var streak: Int
    /// Last edition won, which tells whether the streak is still alive.
    var lastWin: String?

    static func load() -> DailyState? {
        guard let data = UserDefaults(suiteName: group)?.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(DailyState.self, from: data)
    }

    func save() {
        guard let data = try? JSONEncoder().encode(self) else { return }
        UserDefaults(suiteName: Self.group)?.set(data, forKey: Self.key)
    }
}

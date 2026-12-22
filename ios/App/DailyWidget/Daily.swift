import Foundation

struct Token: Decodable, Hashable {
    var kind: String?
    var content: String
    var sub: String?
    var size: String?
    var inset: String?
    var accent: Bool?
    var flipX: Bool?
    var strike: Bool?
    var rotate: Double?
    var crop: [Double]?
    var ghost: Bool?
}

struct RebusScene: Decodable {
    var layout: String?
    var tokens: [Token]
    var bottomTokens: [Token]?
    var containerIndex: Int?
    var divider: Bool?
}

struct DailyPuzzle: Decodable {
    var clue: String
    var scene: RebusScene
    var alt: String
}

/// The same calendar as the game: a new puzzle every day at 8:34, local time.
enum Edition {
    static let puzzles: [DailyPuzzle] = {
        guard let url = Bundle.main.url(forResource: "daily", withExtension: "json"),
              let data = try? Data(contentsOf: url) else { return [] }
        return (try? JSONDecoder().decode([DailyPuzzle].self, from: data)) ?? []
    }()

    static func date(at now: Date, calendar: Calendar = .gregorian) -> Date {
        let release = calendar.date(bySettingHour: 8, minute: 34, second: 0, of: now) ?? now
        return release > now ? calendar.date(byAdding: .day, value: -1, to: release) ?? release : release
    }

    static func number(of edition: Date, calendar: Calendar = .gregorian) -> Int {
        var utc = Calendar.gregorian
        utc.timeZone = TimeZone(identifier: "UTC")!
        let day = utc.date(from: calendar.dateComponents([.year, .month, .day], from: edition))!
        let epoch = utc.date(from: DateComponents(year: 2026, month: 12, day: 16))!
        return max(0, utc.dateComponents([.day], from: epoch, to: day).day ?? 0)
    }

    static func puzzle(for edition: Date) -> DailyPuzzle? {
        puzzles.isEmpty ? nil : puzzles[number(of: edition) % puzzles.count]
    }

    static func key(_ edition: Date, calendar: Calendar = .gregorian) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: edition)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }
}

extension Calendar {
    /// The game always counts Gregorian days, whatever calendar the iPhone uses.
    static var gregorian: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        return calendar
    }
}

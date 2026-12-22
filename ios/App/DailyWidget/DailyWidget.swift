import SwiftUI
import WidgetKit

struct DailyEntry: TimelineEntry {
    let date: Date
    let card: DailyCard?
}

struct DailyProvider: TimelineProvider {
    func placeholder(in context: Context) -> DailyEntry { entry(at: Date(), state: nil) }

    func getSnapshot(in context: Context, completion: @escaping (DailyEntry) -> Void) {
        completion(entry(at: Date(), state: context.isPreview ? nil : DailyState.load()))
    }

    /// Now and the next seven mornings at 8:34, so it works without opening the app.
    func getTimeline(in context: Context, completion: @escaping (Timeline<DailyEntry>) -> Void) {
        let now = Date(), state = DailyState.load(), today = Edition.date(at: now)
        let mornings = (1...7).compactMap { Calendar.gregorian.date(byAdding: .day, value: $0, to: today) }
        completion(Timeline(entries: ([now] + mornings).map { entry(at: $0, state: state) }, policy: .atEnd))
    }

    private func entry(at date: Date, state: DailyState?) -> DailyEntry {
        let edition = Edition.date(at: date)
        guard let puzzle = Edition.puzzle(for: edition) else { return DailyEntry(date: date, card: nil) }
        var card = DailyCard(clue: puzzle.clue, scene: puzzle.scene, alt: puzzle.alt)
        if let state {
            let today = Edition.key(edition)
            let yesterday = Calendar.gregorian.date(byAdding: .day, value: -1, to: edition).map { Edition.key($0) }
            if state.day == today { card.status = state.status; card.tries = state.tries }
            if state.lastWin == today || state.lastWin == yesterday { card.streak = state.streak }
        }
        return DailyEntry(date: date, card: card)
    }
}

struct DailyWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DailyEntry

    var body: some View {
        content.widgetURL(URL(string: "jeroglificos://hoy"))
    }

    @ViewBuilder private var content: some View {
        if let card = entry.card {
            switch family {
            case .accessoryRectangular: LockCard(card: card).surface(.clear, padded: false)
            case .systemMedium: MediumCard(card: card).surface(.white)
            default: SmallCard(card: card).surface(.white)
            }
        } else {
            Text("Abre Jeroglíficos").surface(.white)
        }
    }
}

private extension View {
    @ViewBuilder func surface(_ color: Color, padded: Bool = true) -> some View {
        if #available(iOS 17.0, *) {
            containerBackground(color, for: .widget)
        } else {
            padding(padded ? 14 : 0).background(color)
        }
    }
}

@main
struct DailyWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "daily", provider: DailyProvider()) { DailyWidgetView(entry: $0) }
            .configurationDisplayName("Jeroglífico de hoy")
            .description("La pregunta y el dibujo del día. Cambia cada mañana a las 8:34.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

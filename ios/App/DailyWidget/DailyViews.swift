import SwiftUI

/// Everything a widget shows at one moment.
struct DailyCard {
    var clue: String
    var scene: RebusScene
    var alt: String
    var status = "playing"
    var tries = 0
    var streak = 0
}

private struct Heading: View {
    let card: DailyCard
    var body: some View {
        HStack(spacing: 4) {
            Text("HOY").font(.system(size: 11, weight: .bold)).foregroundColor(.tint)
            Spacer(minLength: 0)
            if card.status == "won" {
                Label("\(card.tries)/6", systemImage: "checkmark.circle.fill")
                    .labelStyle(Tight()).foregroundColor(.won).accessibilityLabel("Acertado en \(card.tries)")
            } else if card.status == "lost" {
                Text("Hecho").foregroundColor(.sub)
            } else if card.streak > 1 {
                Label("\(card.streak)", systemImage: "flame.fill")
                    .labelStyle(Tight()).foregroundColor(.sub).accessibilityLabel("Racha de \(card.streak) días")
            }
        }
        .font(.system(size: 12, weight: .bold))
    }
    struct Tight: LabelStyle {
        func makeBody(configuration: Configuration) -> some View {
            HStack(spacing: 3) { configuration.icon; configuration.title }
        }
    }
}

private struct Clue: View {
    let text: String
    let size: CGFloat
    let lines: Int
    var body: some View {
        Text(text).font(.system(size: size, weight: .semibold)).foregroundColor(.ink)
            .lineLimit(lines).minimumScaleFactor(0.72).fixedSize(horizontal: false, vertical: true)
    }
}

struct SmallCard: View {
    let card: DailyCard
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Heading(card: card)
            Clue(text: card.clue, size: card.clue.count > 72 ? 11 : card.clue.count > 48 ? 12 : 14, lines: 5).layoutPriority(1)
            RebusView(scene: card.scene, alt: card.alt, largest: 58).frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }
}

struct MediumCard: View {
    let card: DailyCard
    var body: some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Heading(card: card)
                Clue(text: card.clue, size: 16, lines: 5)
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            RebusView(scene: card.scene, alt: card.alt).padding(8)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.soft))
        }
    }
}

struct LockCard: View {
    let card: DailyCard
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(card.status == "won" ? "Jeroglífico · \(card.tries)/6" : "Jeroglífico de hoy").font(.caption2.weight(.bold))
            Text(card.clue).font(.caption).lineLimit(3).minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

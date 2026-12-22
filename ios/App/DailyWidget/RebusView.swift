import SwiftUI

extension Color {
    init(hex: UInt32) {
        self.init(.sRGB, red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255)
    }
    static let ink = Color(hex: 0x182033), sub = Color(hex: 0x46546B), tint = Color(hex: 0x2549CC)
    static let soft = Color(hex: 0xEDF1FF), won = Color(hex: 0x117941), hot = Color(hex: 0xBD342B)
}

/// Draws a puzzle with the system fonts, at the largest size that fits.
struct RebusView: View {
    let scene: RebusScene
    var alt = ""
    var largest: CGFloat = 76

    var body: some View {
        ViewThatFits(in: [.horizontal, .vertical]) {
            ForEach(sizes, id: \.self) { Pieces(scene: scene, unit: $0).fixedSize() }
        }
        .foregroundColor(.ink)
        .accessibilityElement()
        .accessibilityLabel(alt)
    }

    private var sizes: [CGFloat] {
        Array(sequence(first: largest) { $0 > 8 ? $0 * 0.9 : nil })
    }
}

private struct Pieces: View {
    let scene: RebusScene
    let unit: CGFloat

    var body: some View {
        let bottom = scene.bottomTokens ?? []
        let inside = scene.layout == "inside"
        VStack(spacing: unit * 0.1) {
            HStack(spacing: unit * 0.14) {
                ForEach(Array(scene.tokens.enumerated()), id: \.offset) { index, token in
                    Piece(token: token, unit: unit, inner: inside && index == (scene.containerIndex ?? 0) ? bottom : [])
                }
            }
            if !inside && !bottom.isEmpty {
                HStack(spacing: unit * 0.14) {
                    ForEach(Array(bottom.enumerated()), id: \.offset) { Piece(token: $1, unit: unit) }
                }
                .padding(.top, scene.divider == true ? unit * 0.1 : 0)
                .overlay(alignment: .top) {
                    if scene.divider == true { Rectangle().frame(height: max(1.5, unit * 0.035)) }
                }
            }
        }
    }
}

private struct Piece: View {
    let token: Token
    let unit: CGFloat
    var inner: [Token] = []

    private var size: CGFloat {
        switch token.size {
        case "sm": return unit * 0.38
        case "md": return unit * 0.5
        case "lg": return unit * 0.9
        case "xl": return unit * 1.12
        case "xxl": return unit * 1.45
        default: return unit * (token.kind == "operator" ? 0.6 : (token.kind ?? "emoji") == "emoji" ? 1 : 0.74)
        }
    }

    var body: some View {
        VStack(spacing: unit * 0.03) {
            glyph
                .scaleEffect(x: token.flipX == true ? -1 : 1)
                .rotationEffect(.degrees(token.rotate ?? 0))
                .overlay {
                    if token.strike == true {
                        Capsule().fill(Color.hot).frame(height: max(2, size * 0.06))
                            .padding(.horizontal, size * -0.06).rotationEffect(.degrees(-20))
                    }
                    if let inset = token.inset {
                        Text(inset).font(.system(size: max(8, size * 0.37), weight: .semibold))
                            .padding(.horizontal, 2).background(Color.white.cornerRadius(3)).fixedSize()
                    }
                    if !inner.isEmpty {
                        HStack(spacing: 1) {
                            ForEach(Array(inner.enumerated()), id: \.offset) { Piece(token: $1, unit: size * 0.42) }
                        }
                        .padding(.horizontal, 2)
                        .background(Color.white.opacity(inner.contains { $0.kind == "text" } ? 0.82 : 0).cornerRadius(4))
                        .shadow(color: .white, radius: 0.8).shadow(color: .white, radius: 0.8).fixedSize()
                    }
                }
            if token.flipX == true {
                Text("←").font(.system(size: size * 0.3, weight: .bold)).foregroundColor(.hot)
            }
            if let sub = token.sub, !sub.isEmpty {
                Text(sub).font(.system(size: max(min(9, unit * 0.6), unit * 0.17), weight: .semibold)).foregroundColor(.sub)
            }
        }
        .foregroundColor(token.accent == true ? .hot : token.kind == "operator" ? .sub : .ink)
    }

    @ViewBuilder private var glyph: some View {
        if token.content == "□" {
            Color.clear.frame(width: size, height: size)
        } else if token.kind == "badge" {
            Text(token.content).font(.system(size: size * 0.7, weight: .bold, design: .serif))
                .foregroundColor(token.content.contains { "♥♦".contains($0) } ? .hot : .ink)
                .padding(.horizontal, size * 0.12).padding(.vertical, size * 0.16)
                .background(RoundedRectangle(cornerRadius: size * 0.12).fill(.white))
                .overlay(RoundedRectangle(cornerRadius: size * 0.12).stroke(Color.ink.opacity(0.3)))
        } else if let crop = token.crop, crop.count == 2 {
            // Same box as the web: the drawing is about 1 wide inside 1.2.
            let edge = size * 0.1, from = crop[0] / 100 * size, to = crop[1] / 100 * size
            let start = from > 0 ? from + edge : 0, end = to < size ? to + edge : size * 1.2
            let whole = Text(token.content).font(.system(size: size)).fixedSize().frame(width: size * 1.2)
            let part = whole.mask(alignment: .leading) { Rectangle().frame(width: end - start).offset(x: start) }
            if token.ghost == true {
                ZStack { whole.grayscale(1).opacity(0.16); part }
            } else {
                part.offset(x: -start).frame(width: end - start, alignment: .leading)
            }
        } else {
            let weight: Font.Weight = token.kind == "operator" ? .light : token.kind == "text" ? .semibold : .regular
            Text(token.content).font(.system(size: size, weight: weight))
        }
    }
}

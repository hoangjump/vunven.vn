import SwiftUI

struct AnimatedSFSymbol: View {
    let name: String
    let color: Color
    let size: CGFloat
    let weight: Font.Weight
    let trigger: Int

    @State private var drawOnActive = false

    init(
        _ name: String,
        color: Color,
        size: CGFloat = 18,
        weight: Font.Weight = .semibold,
        trigger: Int = 0
    ) {
        self.name = name
        self.color = color
        self.size = size
        self.weight = weight
        self.trigger = trigger
    }

    var body: some View {
        Image(systemName: name)
            .font(.system(size: size, weight: weight))
            .foregroundStyle(color)
            .onAppear(perform: runDrawOnIfAvailable)
            .onChange(of: trigger) {
                runDrawOnIfAvailable()
            }
            .modifier(AnimatedSFSymbolEffectModifier(trigger: trigger, drawOnActive: drawOnActive))
    }

    private func runDrawOnIfAvailable() {
        guard #available(iOS 26.0, *) else { return }
        drawOnActive = true
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(650))
            drawOnActive = false
        }
    }
}

private struct AnimatedSFSymbolEffectModifier: ViewModifier {
    let trigger: Int
    let drawOnActive: Bool

    func body(content: Content) -> some View {
        if #available(iOS 26.0, *) {
            content.symbolEffect(.drawOn.byLayer, isActive: drawOnActive)
        } else {
            content.symbolEffect(.bounce, value: trigger)
        }
    }
}

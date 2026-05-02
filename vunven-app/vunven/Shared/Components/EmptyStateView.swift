import SwiftUI

struct EmptyStateView: View {
    let icon: String
    let title: String
    let message: String
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil

    var body: some View {
        VStack(spacing: 16) {
            AnimatedSFSymbol(icon, color: Color.tvGray400, size: 48, weight: .regular)

            Text(title)
                .font(.headline)
                .foregroundStyle(Color.tvGray700)

            Text(message)
                .font(.subheadline)
                .foregroundStyle(Color.tvGray500)
                .multilineTextAlignment(.center)

            if let actionTitle, let action {
                Button(action: action) {
                    Text(actionTitle)
                        .fontWeight(.medium)
                        .foregroundStyle(Color.tvPrimary)
                }
                .padding(.top, 4)
            }
        }
        .padding(40)
        .frame(maxWidth: .infinity)
    }
}

struct ErrorRetryView: View {
    let message: String
    let onRetry: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            AnimatedSFSymbol("exclamationmark.triangle", color: Color.tvWarning, size: 40, weight: .regular)

            Text(message)
                .font(.subheadline)
                .foregroundStyle(Color.tvGray500)
                .multilineTextAlignment(.center)

            Button(action: onRetry) {
                HStack(spacing: 6) {
                    AnimatedSFSymbol("arrow.clockwise", color: .white, size: 14, weight: .semibold)
                    Text("Thử lại")
                }
                .fontWeight(.medium)
                .foregroundStyle(.white)
                .padding(.horizontal, 24)
                .padding(.vertical, 10)
                .background(Color.tvPrimary)
                .clipShape(Capsule())
            }
        }
        .padding(40)
    }
}

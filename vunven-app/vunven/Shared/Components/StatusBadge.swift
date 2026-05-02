import SwiftUI

struct StatusBadge: View {
    let status: TransactionStatus

    var backgroundColor: Color {
        switch status {
        case .pending: return Color.tvWarningLight
        case .confirmed: return Color.tvInfo.opacity(0.1)
        case .approved, .paid: return Color.tvSuccessLight
        case .rejected: return Color.tvDangerLight
        }
    }

    var textColor: Color {
        switch status {
        case .pending: return Color.tvWarning
        case .confirmed: return Color.tvInfo
        case .approved, .paid: return Color.tvSuccess
        case .rejected: return Color.tvDanger
        }
    }

    var body: some View {
        Text(status.displayName)
            .font(.caption)
            .fontWeight(.medium)
            .foregroundStyle(textColor)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(backgroundColor)
            .clipShape(Capsule())
    }
}

#Preview {
    HStack {
        StatusBadge(status: .pending)
        StatusBadge(status: .confirmed)
        StatusBadge(status: .approved)
        StatusBadge(status: .rejected)
    }
}

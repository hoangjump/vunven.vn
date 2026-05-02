import SwiftUI

struct ModerationTarget: Identifiable, Sendable {
    let type: ModerationTargetType
    let targetId: Int
    let userId: Int?
    let userName: String?
    let canBlockUser: Bool

    var id: String { "\(type.rawValue)-\(targetId)" }
}

struct ModerationSheet: View {
    let target: ModerationTarget
    let onBlockedUser: ((Int) -> Void)?
    let onCompleted: (() -> Void)?

    @Environment(\.dismiss) private var dismiss
    @State private var selectedReason: ModerationReason = .spam
    @State private var note = ""
    @State private var isSubmitting = false
    @State private var errorMessage: String?

    private let service = ModerationService()

    var body: some View {
        NavigationStack {
            ScrollView(showsIndicators: false) {
                VStack(alignment: .leading, spacing: 18) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Báo cáo nội dung")
                            .font(.system(size: 22, weight: .bold))
                            .foregroundStyle(Color.tvGray900)
                        Text("Báo cáo giúp \(Config.appName) giữ cộng đồng an toàn hơn.")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                    }

                    VStack(alignment: .leading, spacing: 10) {
                        Text("Lý do")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(Color.tvGray700)

                        ForEach(ModerationReason.allCases) { reason in
                            Button {
                                selectedReason = reason
                            } label: {
                                HStack {
                                    Text(reason.displayName)
                                        .font(.system(size: 14, weight: .medium))
                                        .foregroundStyle(Color.tvGray700)
                                    Spacer()
                                    Image(systemName: selectedReason == reason ? "checkmark.circle.fill" : "circle")
                                        .foregroundStyle(selectedReason == reason ? Color.tvPrimary : Color.tvGray400)
                                }
                                .padding(12)
                                .background(selectedReason == reason ? Color.tvPrimaryLight : Color.tvGray50)
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                            }
                        }
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text("Ghi chú thêm")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(Color.tvGray700)
                        TextField("Mô tả ngắn nếu cần", text: $note, axis: .vertical)
                            .lineLimit(3, reservesSpace: true)
                            .font(.system(size: 14))
                            .padding(12)
                            .background(Color.tvGray50)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    if let errorMessage {
                        Text(errorMessage)
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvDanger)
                    }

                    VStack(spacing: 10) {
                        PrimaryButton("Gửi báo cáo", isLoading: isSubmitting) {
                            Task { await submitReport() }
                        }
                        .disabled(isSubmitting)

                        if target.canBlockUser, let userId = target.userId {
                            Button(role: .destructive) {
                                Task { await blockUser(userId) }
                            } label: {
                                HStack {
                                    Image(systemName: "person.crop.circle.badge.xmark")
                                    Text("Chặn \(target.userName ?? "người dùng này")")
                                }
                                .font(.system(size: 14, weight: .semibold))
                                .frame(maxWidth: .infinity)
                                .frame(height: 48)
                                .background(Color.tvDanger.opacity(0.08))
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                            }
                            .disabled(isSubmitting)
                        }
                    }
                    .padding(.top, 6)
                }
                .padding(20)
            }
            .background(Color.tvBackground)
            .navigationTitle("An toàn cộng đồng")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Đóng") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    }

    private func submitReport() async {
        guard !isSubmitting else { return }
        isSubmitting = true
        errorMessage = nil
        defer { isSubmitting = false }

        do {
            try await service.report(
                targetType: target.type,
                targetId: target.targetId,
                reason: selectedReason,
                note: note
            )
            HapticManager.notification(.success)
            onCompleted?()
            dismiss()
        } catch {
            errorMessage = error.localizedDescription
            HapticManager.notification(.warning)
        }
    }

    private func blockUser(_ userId: Int) async {
        guard !isSubmitting else { return }
        isSubmitting = true
        errorMessage = nil
        defer { isSubmitting = false }

        do {
            try await service.blockUser(userId)
            HapticManager.notification(.success)
            onBlockedUser?(userId)
            dismiss()
        } catch {
            errorMessage = error.localizedDescription
            HapticManager.notification(.warning)
        }
    }
}

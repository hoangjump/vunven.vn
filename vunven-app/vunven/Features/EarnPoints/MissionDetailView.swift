import SwiftUI
import PhotosUI

@Observable
final class MissionDetailViewModel {
    let mission: Mission
    var isSubmitting = false
    var note = ""
    var selectedPhoto: [PhotosPickerItem] = []
    var proofImage: UIImage?
    var proofUrl: String?
    var error: String?
    var submitted = false

    init(mission: Mission) {
        self.mission = mission
    }

    func processPhoto() async {
        guard let item = selectedPhoto.first,
              let data = try? await item.loadTransferable(type: Data.self),
              let image = UIImage(data: data) else { return }
        proofImage = image
        selectedPhoto = []
    }

    func submit() async {
        isSubmitting = true
        error = nil
        defer { isSubmitting = false }

        if mission.requiresProof == true && proofImage == nil {
            error = "Vui lòng chọn ảnh minh chứng trước khi gửi."
            return
        }

        if let image = proofImage {
            guard let data = image.jpegData(compressionQuality: 0.8) else {
                error = "Không đọc được ảnh minh chứng. Vui lòng chọn ảnh khác."
                return
            }

            do {
                proofUrl = try await APIClient.shared.uploadImage(data, filename: "mission_\(mission.missionId).jpg")
            } catch {
                self.error = "Không tải được ảnh minh chứng. Vui lòng thử lại."
                return
            }
        }

        if mission.requiresProof == true && proofUrl == nil {
            error = "Không tải được ảnh minh chứng. Vui lòng thử lại."
            return
        }

        do {
            try await APIClient.shared.requestVoid(
                .submitMission(missionId: mission.missionId, proofImageUrl: proofUrl, note: note.isEmpty ? nil : note)
            )
            HapticManager.notification(.success)
            submitted = true
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct MissionDetailView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var vm: MissionDetailViewModel

    init(mission: Mission) {
        _vm = State(initialValue: MissionDetailViewModel(mission: mission))
    }

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 20) {
                // Header
                VStack(spacing: 12) {
                    if let imageUrl = vm.mission.imageUrl, let url = URL(string: imageUrl) {
                        AsyncImage(url: url) { image in
                            image.resizable().scaledToFill()
                        } placeholder: {
                            missionIcon
                        }
                        .frame(width: 64, height: 64)
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                    } else {
                        missionIcon
                    }

                    Text(vm.mission.title)
                        .font(.system(size: 18, weight: .bold))
                        .multilineTextAlignment(.center)

                    HStack(spacing: 16) {
                        Label("+\(vm.mission.rewardXu) \(Config.pointUnit)", systemImage: "star.fill")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundStyle(Color.tvPrimary)

                        Label(vm.mission.categoryDisplay, systemImage: "tag")
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                    }
                }
                .padding(.top, 8)

                // Status badge
                if vm.submitted || vm.mission.isPending {
                    missionStatusCard(
                        icon: "clock.fill",
                        title: "Bài nộp đã được gửi",
                        message: "\(Config.appName) sẽ thông báo khi bài được duyệt. Nếu hợp lệ, hạt gạo thưởng sẽ được cộng tự động.",
                        color: .tvWarning,
                        background: Color.tvWarningLight
                    )
                } else if vm.mission.isCompleted {
                    missionStatusCard(
                        icon: "checkmark.seal.fill",
                        title: "Nhiệm vụ đã hoàn thành",
                        message: "Bài nộp của bạn đã được duyệt. Chúng tôi đã trả +\(vm.mission.rewardXu) \(Config.pointUnit) vào tài khoản.",
                        color: .tvSuccess,
                        background: Color.tvSuccessLight
                    )
                }

                // Description
                if let desc = vm.mission.description, !desc.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Mô tả")
                            .font(.system(size: 14, weight: .semibold))
                        Text(desc)
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray700)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(16)
                    .tvCard()
                }

                // Instructions
                if let instructions = vm.mission.instructions, !instructions.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Hướng dẫn")
                            .font(.system(size: 14, weight: .semibold))
                        Text(instructions)
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray700)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(16)
                    .tvCard()
                }

                // Submit form (only if available)
                if vm.mission.isAvailable && !vm.submitted {
                    submitForm
                }

                Spacer().frame(height: 40)
            }
            .padding(.horizontal, 16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Nhiệm vụ")
        .navigationBarTitleDisplayMode(.inline)
    }

    // MARK: - Mission Icon

    private var missionIcon: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 16)
                .fill(Color.tvPrimary.opacity(0.1))
                .frame(width: 64, height: 64)
            Image(systemName: categoryIcon)
                .font(.system(size: 26))
                .foregroundStyle(Color.tvPrimary)
        }
    }

    private func missionStatusCard(
        icon: String,
        title: String,
        message: String,
        color: Color,
        background: Color
    ) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon)
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(color)
                .frame(width: 28, height: 28)

            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(Color.tvGray900)
                Text(message)
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
                    .fixedSize(horizontal: false, vertical: true)
            }

            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(background)
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }

    private var categoryIcon: String {
        switch vm.mission.category {
        case "social": return "person.2.fill"
        case "shopping": return "cart.fill"
        case "referral": return "link"
        default: return "star.fill"
        }
    }

    // MARK: - Submit Form

    private var submitForm: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Nộp bài")
                .font(.system(size: 15, weight: .bold))

            // Proof upload (if required)
            if vm.mission.requiresProof == true {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Ảnh minh chứng")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.tvGray700)

                    if let image = vm.proofImage {
                        ZStack(alignment: .topTrailing) {
                            Image(uiImage: image)
                                .resizable()
                                .scaledToFill()
                                .frame(maxWidth: .infinity)
                                .frame(height: 200)
                                .clipShape(RoundedRectangle(cornerRadius: 12))

                            Button {
                                vm.proofImage = nil
                            } label: {
                                Image(systemName: "xmark.circle.fill")
                                    .font(.system(size: 22))
                                    .foregroundStyle(.white)
                                    .background(Circle().fill(.black.opacity(0.5)))
                            }
                            .padding(8)
                        }
                    } else {
                        PhotosPicker(selection: $vm.selectedPhoto, maxSelectionCount: 1, matching: .images) {
                            VStack(spacing: 8) {
                                Image(systemName: "camera.fill")
                                    .font(.system(size: 24))
                                    .foregroundStyle(Color.tvGray400)
                                Text("Chụp / chọn ảnh minh chứng")
                                    .font(.system(size: 13))
                                    .foregroundStyle(Color.tvGray500)
                            }
                            .frame(maxWidth: .infinity)
                            .frame(height: 120)
                            .background(Color.tvGray50)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(Color.tvGray200, style: StrokeStyle(lineWidth: 1, dash: [6]))
                            )
                        }
                        .onChange(of: vm.selectedPhoto) {
                            Task { await vm.processPhoto() }
                        }
                    }
                }
            }

            // Note
            VStack(alignment: .leading, spacing: 6) {
                Text("Ghi chú (không bắt buộc)")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Color.tvGray700)
                TextEditor(text: $vm.note)
                    .font(.system(size: 14))
                    .frame(minHeight: 80)
                    .padding(8)
                    .background(Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
            }

            if let error = vm.error {
                Text(error)
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvDanger)
            }

            // Submit button
            PrimaryButton(
                vm.isSubmitting ? "Đang gửi..." : "Gửi bài nộp",
                isLoading: vm.isSubmitting
            ) {
                Task { await vm.submit() }
            }
            .disabled(vm.mission.requiresProof == true && vm.proofImage == nil)
            .opacity(vm.mission.requiresProof == true && vm.proofImage == nil ? 0.5 : 1)
        }
        .padding(16)
        .tvCard()
    }
}

// MARK: - Mission category display helper
extension Mission {
    var categoryDisplay: String {
        switch category {
        case "social": return "Mạng xã hội"
        case "shopping": return "Mua sắm"
        case "referral": return "Giới thiệu"
        default: return "Chung"
        }
    }
}

#Preview {
    NavigationStack {
        MissionDetailView(mission: Mission(
            missionId: 1, title: "Test Mission", description: "Mô tả test",
            instructions: "Bước 1...", imageUrl: nil, rewardXu: 200,
            rewardDescription: nil, category: "social", maxPerUser: 1,
            maxTotal: nil, completedCount: 0, requiresProof: true,
            proofType: "screenshot", startsAt: nil, expiresAt: nil,
            isActive: true, userStatus: "available", userSubmissions: 0
        ))
    }
}

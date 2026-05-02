import SwiftUI
import PhotosUI

@Observable
final class EditProfileViewModel {
    var fullName = ""
    var phone = ""
    var avatarUrl: String?
    var isSaving = false
    var isUploadingAvatar = false
    var error: String?
    var saved = false

    // Photo picker
    var selectedPhoto: [PhotosPickerItem] = []
    var newAvatarImage: UIImage?

    func loadFromUser(_ user: User) {
        fullName = user.fullName
        phone = user.phone ?? ""
        avatarUrl = user.avatar
    }

    func processPhoto() async {
        guard let item = selectedPhoto.first,
              let data = try? await item.loadTransferable(type: Data.self),
              let image = UIImage(data: data) else { return }
        newAvatarImage = image
        selectedPhoto = []

        // Upload immediately
        await uploadAvatar()
    }

    func uploadAvatar() async {
        guard let image = newAvatarImage, let data = image.jpegData(compressionQuality: 0.8) else { return }
        isUploadingAvatar = true
        do {
            let url = try await APIClient.shared.uploadAvatar(data)
            avatarUrl = url
        } catch {
            self.error = "Upload ảnh thất bại"
        }
        isUploadingAvatar = false
    }

    func save() async {
        isSaving = true
        error = nil

        var body: [String: Any] = [:]
        if !fullName.isEmpty { body["fullName"] = fullName }
        if !phone.isEmpty { body["phone"] = phone }
        if let avatarUrl { body["avatar"] = avatarUrl }

        guard !body.isEmpty else {
            isSaving = false
            return
        }

        do {
            let _: User = try await APIClient.shared.request(
                APIEndpoint(path: "/users/me", method: .put, body: body)
            )
            HapticManager.notification(.success)
            saved = true
        } catch {
            self.error = error.localizedDescription
        }
        isSaving = false
    }
}

struct EditProfileView: View {
    @Environment(AuthManager.self) private var authManager
    @Environment(\.dismiss) private var dismiss
    @State private var vm = EditProfileViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 24) {
                // Avatar
                VStack(spacing: 10) {
                    PhotosPicker(selection: $vm.selectedPhoto, maxSelectionCount: 1, matching: .images) {
                        ZStack {
                            if let image = vm.newAvatarImage {
                                Image(uiImage: image)
                                    .resizable()
                                    .scaledToFill()
                                    .frame(width: 80, height: 80)
                                    .clipShape(Circle())
                            } else if let url = vm.avatarUrl, let imgUrl = URL(string: url) {
                                AsyncImage(url: imgUrl) { image in
                                    image.resizable().scaledToFill()
                                } placeholder: {
                                    avatarPlaceholder
                                }
                                .frame(width: 80, height: 80)
                                .clipShape(Circle())
                            } else {
                                avatarPlaceholder
                            }

                            // Camera badge
                            ZStack {
                                Circle()
                                    .fill(Color.tvPrimary)
                                    .frame(width: 28, height: 28)
                                if vm.isUploadingAvatar {
                                    ProgressView()
                                        .tint(.white)
                                        .scaleEffect(0.6)
                                } else {
                                    Image(systemName: "camera.fill")
                                        .font(.system(size: 12))
                                        .foregroundStyle(.white)
                                }
                            }
                            .offset(x: 28, y: 28)
                        }
                    }
                    .onChange(of: vm.selectedPhoto) {
                        Task { await vm.processPhoto() }
                    }

                    Text("Bấm để đổi ảnh đại diện")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray400)
                }

                // Full Name
                VStack(alignment: .leading, spacing: 6) {
                    Text("Họ và tên")
                        .font(.system(size: 13, weight: .semibold))
                    TVTextField(placeholder: "Nhập họ và tên", text: $vm.fullName, icon: "person")
                }

                // Phone
                VStack(alignment: .leading, spacing: 6) {
                    Text("Số điện thoại")
                        .font(.system(size: 13, weight: .semibold))
                    TVTextField(placeholder: "VD: 0901234567", text: $vm.phone, icon: "phone", keyboardType: .phonePad)
                }

                // Email (read-only)
                VStack(alignment: .leading, spacing: 6) {
                    Text("Email")
                        .font(.system(size: 13, weight: .semibold))
                    HStack(spacing: 12) {
                        Image(systemName: "envelope")
                            .foregroundStyle(Color.tvGray400)
                            .frame(width: 20)
                        Text(authManager.user?.email ?? "")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray500)
                        Spacer()
                        Image(systemName: "lock.fill")
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray400)
                    }
                    .padding(.horizontal, 16)
                    .frame(height: 50)
                    .background(Color.tvGray100)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }

                if let error = vm.error {
                    Text(error)
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvDanger)
                }

                PrimaryButton("Lưu thay đổi", isLoading: vm.isSaving) {
                    Task {
                        await vm.save()
                        if vm.saved {
                            await authManager.refreshUserProfile()
                            dismiss()
                        }
                    }
                }
                .disabled(vm.fullName.isEmpty)
            }
            .padding(20)
        }
        .background(Color.tvBackground)
        .navigationTitle("Chỉnh sửa hồ sơ")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            if let user = authManager.user {
                vm.loadFromUser(user)
            }
        }
    }

    private var avatarPlaceholder: some View {
        ZStack {
            Circle()
                .fill(Color.tvPrimary.opacity(0.1))
                .frame(width: 80, height: 80)
            Text(String(authManager.user?.fullName.prefix(1) ?? "?").uppercased())
                .font(.system(size: 28, weight: .bold))
                .foregroundStyle(Color.tvPrimary)
        }
    }
}

#Preview {
    NavigationStack {
        EditProfileView()
            .environment(AuthManager())
    }
}

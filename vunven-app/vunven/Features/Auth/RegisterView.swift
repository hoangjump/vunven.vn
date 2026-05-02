import SwiftUI

struct RegisterView: View {
    @Environment(AuthManager.self) private var authManager
    @Environment(\.dismiss) private var dismiss
    @State private var fullName = ""
    @State private var email = ""
    @State private var password = ""
    @State private var referralCode = ""
    @State private var isLoading = false
    @State private var errorMessage: String?

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                // Header
                VStack(spacing: 8) {
                    Text("Tạo tài khoản")
                        .font(.title)
                        .fontWeight(.bold)

                    Text("Đăng ký để bắt đầu nhận hạt gạo mua sắm")
                        .font(.subheadline)
                        .foregroundStyle(Color.tvGray500)
                }
                .padding(.top, 20)

                // Form
                VStack(spacing: 12) {
                    TVTextField(placeholder: "Họ và tên", text: $fullName, icon: "person")
                    TVTextField(placeholder: "Email", text: $email, icon: "envelope", keyboardType: .emailAddress)
                    TVTextField(placeholder: "Mật khẩu", text: $password, icon: "lock", isSecure: true)
                    TVTextField(placeholder: "Mã giới thiệu (không bắt buộc)", text: $referralCode, icon: "gift")
                }

                if let errorMessage {
                    Text(errorMessage)
                        .font(.caption)
                        .foregroundStyle(Color.tvDanger)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }

                PrimaryButton("Đăng ký", isLoading: isLoading) {
                    Task { await register() }
                }
                .disabled(fullName.isEmpty || email.isEmpty || password.count < 6)

                LegalLinksFooter(prefix: "Bằng việc đăng ký, bạn đồng ý với")
            }
            .padding(24)
        }
        .navigationTitle("Đăng ký")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func register() async {
        isLoading = true
        errorMessage = nil
        do {
            try await authManager.register(
                email: email,
                password: password,
                fullName: fullName,
                referralCode: referralCode.isEmpty ? nil : referralCode
            )
            dismiss()
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }
}

#Preview {
    NavigationStack {
        RegisterView()
            .environment(AuthManager())
    }
}

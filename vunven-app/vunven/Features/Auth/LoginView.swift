import SwiftUI

struct LoginView: View {
    @Environment(AuthManager.self) private var authManager
    @Environment(\.dismiss) private var dismiss
    @State private var email = ""
    @State private var password = ""
    @State private var isLoading = false
    @State private var errorMessage: String?
    @State private var showRegister = false
    @State private var showReactivateAlert = false
    @State private var reactivateMessage = "Tài khoản đang trong thời gian chờ xóa. Bạn có muốn hủy xóa và đăng nhập lại không?"

    var body: some View {
        NavigationStack {
            ScrollView(showsIndicators: false) {
                VStack(spacing: 28) {
                    // Logo
                    VStack(spacing: 16) {
                        Image(Config.logoAssetName)
                            .resizable()
                            .scaledToFit()
                            .frame(height: 48)

                        Text("Hạt gạo thưởng mua sắm thông minh")
                            .font(.system(size: 15))
                            .foregroundStyle(Color.tvGray500)
                    }
                    .padding(.top, 60)

                    // Form
                    VStack(spacing: 14) {
                        TVTextField(placeholder: "Email", text: $email, icon: "envelope", keyboardType: .emailAddress)
                        TVTextField(placeholder: "Mật khẩu", text: $password, icon: "lock", isSecure: true)
                    }

                    // Error
                    if let errorMessage {
                        HStack(spacing: 6) {
                            Image(systemName: "exclamationmark.circle.fill")
                                .font(.system(size: 13))
                            Text(errorMessage)
                                .font(.system(size: 13))
                        }
                        .foregroundStyle(Color.tvDanger)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }

                    // Login Button
                    PrimaryButton("Đăng nhập", isLoading: isLoading) {
                        Task { await login() }
                    }
                    .disabled(email.isEmpty || password.isEmpty)
                    .opacity(email.isEmpty || password.isEmpty ? 0.6 : 1)

                    // Divider
                    HStack(spacing: 16) {
                        Rectangle().frame(height: 0.5).foregroundStyle(Color.tvGray200)
                        Text("hoặc")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray400)
                        Rectangle().frame(height: 0.5).foregroundStyle(Color.tvGray200)
                    }

                    // Social login
                    VStack(spacing: 12) {
                        // Google
                        Button {
                            Task { await loginWithGoogle() }
                        } label: {
                            HStack(spacing: 10) {
                                Image("GoogleLogo")
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: 20, height: 20)
                                Text("Đăng nhập bằng Google")
                                    .font(.system(size: 15, weight: .medium))
                                    .foregroundStyle(Color.tvGray700)
                            }
                            .frame(maxWidth: .infinity)
                            .frame(height: 50)
                            .background(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(Color.tvGray200, lineWidth: 1)
                            )
                        }
                        .disabled(isLoading)

                        // Apple
                        Button {
                            Task { await loginWithApple() }
                        } label: {
                            HStack(spacing: 10) {
                                Image(systemName: "apple.logo")
                                    .font(.system(size: 18))
                                Text("Đăng nhập bằng Apple")
                                    .font(.system(size: 15, weight: .medium))
                            }
                            .frame(maxWidth: .infinity)
                            .frame(height: 50)
                            .background(.black)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                        }
                        .disabled(isLoading)
                    }

                    // Register
                    HStack(spacing: 4) {
                        Text("Chưa có tài khoản?")
                            .foregroundStyle(Color.tvGray500)
                        Button("Đăng ký") {
                            showRegister = true
                        }
                        .foregroundStyle(Color.tvPrimary)
                        .fontWeight(.semibold)
                    }
                    .font(.system(size: 14))
                    .padding(.top, 4)

                    LegalLinksFooter()
                }
                .padding(.horizontal, 24)
                .padding(.bottom, 40)
            }
            .background(Color.white)
            .navigationDestination(isPresented: $showRegister) {
                RegisterView()
            }
            .alert("Tài khoản đang chờ xóa", isPresented: $showReactivateAlert) {
                Button("Để sau", role: .cancel) {}
                Button("Hủy xóa & đăng nhập") {
                    Task { await reactivateAccount() }
                }
            } message: {
                Text(reactivateMessage)
            }
        }
    }

    private func login() async {
        isLoading = true
        errorMessage = nil
        do {
            try await authManager.login(email: email, password: password)
            HapticManager.notification(.success)
            dismiss()
        } catch APIError.accountDeletionScheduled(let message) {
            reactivateMessage = message
            errorMessage = message
            showReactivateAlert = true
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }

    private func reactivateAccount() async {
        isLoading = true
        errorMessage = nil
        do {
            try await authManager.reactivateAccount(email: email, password: password)
            HapticManager.notification(.success)
            dismiss()
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }

    private func loginWithGoogle() async {
        isLoading = true
        errorMessage = nil
        do {
            let idToken = try await GoogleSignInHelper.shared.signIn()
            try await authManager.loginWithGoogle(idToken: idToken)
            HapticManager.notification(.success)
            dismiss()
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }

    private func loginWithApple() async {
        isLoading = true
        errorMessage = nil
        do {
            let helper = AppleSignInHelper()
            let result = try await helper.signIn()
            try await authManager.loginWithApple(
                identityToken: result.identityToken,
                fullName: result.fullName,
                email: result.email
            )
            HapticManager.notification(.success)
            dismiss()
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }
}

#Preview {
    LoginView()
        .environment(AuthManager())
}

import SwiftUI

struct TVTextField: View {
    let placeholder: String
    @Binding var text: String
    var icon: String? = nil
    var isSecure: Bool = false
    var keyboardType: UIKeyboardType = .default

    @State private var isPasswordVisible = false

    var body: some View {
        HStack(spacing: 12) {
            if let icon {
                AnimatedSFSymbol(icon, color: Color.tvGray400, size: 16, weight: .regular)
                    .frame(width: 20)
            }

            if isSecure && !isPasswordVisible {
                SecureField(placeholder, text: $text)
            } else {
                TextField(placeholder, text: $text)
                    .keyboardType(keyboardType)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
            }

            if isSecure {
                Button {
                    isPasswordVisible.toggle()
                } label: {
                    AnimatedSFSymbol(isPasswordVisible ? "eye.slash" : "eye", color: Color.tvGray400, size: 16, weight: .regular)
                }
            }
        }
        .padding(.horizontal, 16)
        .frame(height: 50)
        .background(Color.tvGray50)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}

#Preview {
    VStack(spacing: 12) {
        TVTextField(placeholder: "Email", text: .constant(""), icon: "envelope")
        TVTextField(placeholder: "Mật khẩu", text: .constant(""), icon: "lock", isSecure: true)
    }
    .padding()
}

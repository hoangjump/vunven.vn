import SwiftUI

struct LegalLinksFooter: View {
    var prefix = "Bằng việc tiếp tục, bạn đồng ý với"
    var font: Font = .caption2
    var alignment: TextAlignment = .center

    var body: some View {
        VStack(spacing: 6) {
            Text(prefix)
                .foregroundStyle(Color.tvGray400)

            HStack(spacing: 4) {
                Link("Điều khoản sử dụng", destination: Config.termsURL)
                Text("và")
                    .foregroundStyle(Color.tvGray400)
                Link("Chính sách quyền riêng tư", destination: Config.privacyPolicyURL)
            }
            .foregroundStyle(Color.tvPrimary)
        }
        .font(font)
        .multilineTextAlignment(alignment)
        .frame(maxWidth: .infinity)
    }
}

#Preview {
    LegalLinksFooter()
        .padding()
}

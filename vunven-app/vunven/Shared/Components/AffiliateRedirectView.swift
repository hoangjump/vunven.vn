import SwiftUI

/// Full screen overlay → resolve redirect → open Shopee/Lazada app
struct AffiliateRedirectView: View {
    let url: URL
    let productName: String
    @Environment(\.dismiss) private var dismiss
    @State private var dots = ""
    @State private var status = "Đang kiểm tra và chuyển hướng"

    var body: some View {
        VStack(spacing: 28) {
            Spacer()

            Image(Config.logoAssetName)
                .resizable()
                .scaledToFit()
                .frame(height: 44)

            ProgressView()
                .scaleEffect(1.3)
                .tint(Color.tvPrimary)

            VStack(spacing: 8) {
                Text("\(status)\(dots)")
                    .font(.system(size: 16, weight: .semibold))
                    .multilineTextAlignment(.center)
                    .foregroundStyle(Color.tvGray900)

                Text(productName)
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray500)
                    .lineLimit(2)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 32)
            }

            HStack(spacing: 8) {
                Image(systemName: "checkmark.shield.fill")
                    .font(.system(size: 15))
                    .foregroundStyle(Color.tvSuccess)
                Text("Hãy mua sắm ngay để nhận hạt gạo")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Color.tvSuccess)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
            .background(Color.tvSuccessLight)
            .clipShape(Capsule())

            Spacer()

            Text("Powered by \(Config.appName)")
                .font(.system(size: 11))
                .foregroundStyle(Color.tvGray400)
                .padding(.bottom, 40)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.white)
        .task {
            // Animate dots
            Task {
                for _ in 0..<10 {
                    for i in 1...3 {
                        try? await Task.sleep(for: .milliseconds(300))
                        dots = String(repeating: ".", count: i)
                    }
                }
            }

            // Resolve redirect URL → get final Shopee/Lazada affiliate link
            status = "Đang tạo link nhận hạt gạo"
            let finalURL = await resolveRedirect(url)

            status = "Đang chuyển hướng"
            try? await Task.sleep(for: .milliseconds(500))

            // Open final URL (Shopee/Lazada app will catch it)
            await UIApplication.shared.open(finalURL)

            try? await Task.sleep(for: .seconds(0.5))
            dismiss()
        }
    }

    /// Follow redirects to get final destination URL
    private func resolveRedirect(_ url: URL) async -> URL {
        let requestURL = VunVenShortLinkResolver.directAPIRedirectURL(for: url) ?? url
        var request = URLRequest(url: requestURL)
        request.httpMethod = "GET"
        request.setValue(Config.platform, forHTTPHeaderField: "X-Platform")

        if requestURL.absoluteString.contains("/flash-deals/go") || requestURL.absoluteString.contains("/lazada/go") {
            request.setValue(Config.ecosystemAppKey, forHTTPHeaderField: "X-VunVen-App-Key")
        }

        // Don't follow redirects — capture Location header
        let session = URLSession(configuration: .default, delegate: RedirectStopper(), delegateQueue: nil)

        do {
            let (_, response) = try await session.data(for: request)
            if let httpResponse = response as? HTTPURLResponse,
               (300...399).contains(httpResponse.statusCode),
               let location = httpResponse.value(forHTTPHeaderField: "Location"),
               let redirectURL = URL(string: location) {
                return redirectURL
            }
        } catch {}

        // Fallback: return original
        return requestURL
    }
}

/// URLSession delegate that stops auto-following redirects
final class RedirectStopper: NSObject, URLSessionTaskDelegate {
    nonisolated func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        // Stop redirect — return nil to capture the redirect response
        completionHandler(nil)
    }
}

#Preview {
    AffiliateRedirectView(
        url: URL(string: "\(Config.apiBaseURL)/flash-deals/go/1/2")!,
        productName: "Bàn Chải Chà Giày Dép Đa Năng"
    )
}

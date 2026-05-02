import SwiftUI

enum VunVenShortLinkResolver {
    static func directAPIRedirectURL(for url: URL) -> URL? {
        guard isVunVenShortLink(url) else { return nil }

        let pathComponents = url.pathComponents.filter { $0 != "/" }
        let shortCode = pathComponents[1]
        return URL(string: "\(Config.apiBaseURL)/url-shortener/r/\(shortCode)")
    }

    static func isVunVenShortLink(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased(),
              let brandHost = URL(string: Config.webBaseURL)?.host?.lowercased(),
              host == brandHost || host == "www.\(brandHost)" else {
            return false
        }

        let pathComponents = url.pathComponents.filter { $0 != "/" }
        guard pathComponents.count == 2,
              pathComponents[0] == "s",
              pathComponents[1] != "post" else {
            return false
        }

        return pathComponents[1].range(of: #"^[A-Za-z0-9]+$"#, options: .regularExpression) != nil
    }
}

@Observable
@MainActor
final class ShortLinkRedirectViewModel {
    var status = "Đang chuẩn bị mở Shopee"
    var resolvedURLText: String?
    var errorMessage: String?

    private var didOpenDestination = false

    func start(shortURL: String, onFinish: @escaping () -> Void) {
        Task {
            let fallbackURL = URL(string: shortURL)
            let resolvedURL = await resolveRedirect(from: shortURL) ?? fallbackURL

            if let resolvedURL {
                resolvedURLText = resolvedURL.absoluteString
                await openDestination(resolvedURL, onFinish: onFinish)
            } else {
                errorMessage = "Không thể mở liên kết."
                onFinish()
            }
        }
    }

    private func resolveRedirect(from shortURL: String) async -> URL? {
        guard let url = URL(string: shortURL) else { return nil }

        status = "Đang phân giải link nhận hạt gạo"
        if let directRedirectURL = VunVenShortLinkResolver.directAPIRedirectURL(for: url) {
            status = "Đang lấy link Shopee"
            let resolvedURL = await resolveRedirectChain(startingAt: directRedirectURL)
            if resolvedURL.absoluteString != directRedirectURL.absoluteString {
                return resolvedURL
            }
        }

        return await resolveRedirectChain(startingAt: url)
    }

    private func resolveRedirectChain(startingAt startURL: URL) async -> URL {
        var currentURL = startURL
        var visited = Set<String>()
        let delegate = ShortLinkRedirectStopper()
        let session = URLSession(configuration: .ephemeral, delegate: delegate, delegateQueue: nil)

        for _ in 0..<8 {
            let currentAbsolute = currentURL.absoluteString
            guard visited.insert(currentAbsolute).inserted else {
                break
            }

            if isMarketplaceURL(currentURL) {
                status = "Đã nhận link Shopee"
                return currentURL
            }

            var request = URLRequest(url: currentURL)
            request.httpMethod = "GET"
            request.timeoutInterval = 15
            request.setValue("ios", forHTTPHeaderField: "X-Platform")
            request.setValue("text/html,application/xhtml+xml,application/json", forHTTPHeaderField: "Accept")

            do {
                let (data, response) = try await session.data(for: request)
                guard let httpResponse = response as? HTTPURLResponse else {
                    return currentURL
                }

                if (300...399).contains(httpResponse.statusCode),
                   let location = httpResponse.value(forHTTPHeaderField: "Location"),
                   let nextURL = URL(string: location, relativeTo: currentURL)?.absoluteURL {
                    currentURL = nextURL
                    status = isMarketplaceURL(nextURL) ? "Đã nhận link Shopee" : "Đang theo dõi chuyển hướng"
                    continue
                }

                if let embeddedURL = extractMarketplaceURL(from: data) {
                    status = "Đã nhận link Shopee"
                    return embeddedURL
                }

                return currentURL
            } catch {
                errorMessage = error.localizedDescription
                return currentURL
            }
        }

        return currentURL
    }

    private func isMarketplaceURL(_ url: URL) -> Bool {
        let host = (url.host ?? "").lowercased()
        return host.contains("shopee.vn")
            || host.contains("shp.ee")
            || host.contains("s.shopee.vn")
            || host.contains("lazada.vn")
            || host.contains("s.lazada.vn")
    }

    private func extractMarketplaceURL(from data: Data) -> URL? {
        guard let html = String(data: data, encoding: .utf8) else { return nil }
        let patterns = [
            #"https?:\\?/\\?/(?:s\.)?shopee\.vn[^"'<\s\\]+"#,
            #"https?:\\?/\\?/shp\.ee[^"'<\s\\]+"#,
            #"https?:\\?/\\?/(?:s\.)?lazada\.vn[^"'<\s\\]+"#,
        ]

        for pattern in patterns {
            guard let regex = try? NSRegularExpression(pattern: pattern) else { continue }
            let range = NSRange(html.startIndex..<html.endIndex, in: html)
            guard let match = regex.firstMatch(in: html, range: range),
                  let matchRange = Range(match.range, in: html) else { continue }

            let raw = String(html[matchRange])
                .replacingOccurrences(of: "\\/", with: "/")
                .replacingOccurrences(of: "&amp;", with: "&")
            if let url = URL(string: raw) {
                return url
            }
        }

        return nil
    }

    private func openDestination(_ url: URL, onFinish: @escaping () -> Void) async {
        guard !didOpenDestination else { return }
        didOpenDestination = true

        status = "Đang mở Shopee"
        await openPreferMarketplaceApp(url)
        onFinish()
    }

    private func openPreferMarketplaceApp(_ url: URL) async {
        if isMarketplaceURL(url) {
            let openedAsUniversalLink = await UIApplication.shared.open(
                url,
                options: [.universalLinksOnly: true]
            )
            if openedAsUniversalLink {
                return
            }
        }

        await UIApplication.shared.open(url)
    }
}

final class ShortLinkRedirectStopper: NSObject, URLSessionTaskDelegate {
    nonisolated func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}

struct ShortLinkRedirectView: View {
    let shortURL: String
    let onFinish: () -> Void

    @State private var vm = ShortLinkRedirectViewModel()

    var body: some View {
        ZStack {
            Color.white.ignoresSafeArea()

            VStack(spacing: 18) {
                Spacer()

                Image(Config.logoAssetName)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 150)

                ProgressView()
                    .tint(Color.tvPrimary)
                    .scaleEffect(1.1)

                VStack(spacing: 8) {
                    Text(vm.status)
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)
                        .multilineTextAlignment(.center)

                    Text(shortURL)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(2)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 28)

                    if let resolvedURLText = vm.resolvedURLText {
                        Text(resolvedURLText)
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(Color.tvPrimary)
                            .lineLimit(2)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 28)
                    }

                    if let errorMessage = vm.errorMessage {
                        Text(errorMessage)
                            .font(.system(size: 12))
                            .foregroundStyle(Color.tvGray500)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 28)
                    }
                }

                Spacer()
            }
            .padding(.vertical, 28)
        }
        .task {
            vm.start(shortURL: shortURL, onFinish: onFinish)
        }
    }
}

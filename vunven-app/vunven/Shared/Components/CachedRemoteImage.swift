import SwiftUI
import UIKit

@MainActor
final class RemoteImageCache {
    static let shared = RemoteImageCache()

    private let memoryCache = NSCache<NSURL, UIImage>()
    private var failedURLs: Set<String> = []
    private var didConfigureURLCache = false

    private init() {}

    func configureSharedURLCacheIfNeeded() {
        guard !didConfigureURLCache else { return }
        didConfigureURLCache = true

        URLCache.shared = URLCache(
            memoryCapacity: 64 * 1024 * 1024,
            diskCapacity: 256 * 1024 * 1024,
            diskPath: "tv_remote_image_cache"
        )
    }

    func image(for url: URL) -> UIImage? {
        if let cachedImage = memoryCache.object(forKey: url as NSURL) {
            return cachedImage
        }

        let request = URLRequest(url: url, cachePolicy: .returnCacheDataElseLoad)
        guard let cachedResponse = URLCache.shared.cachedResponse(for: request),
              let image = UIImage(data: cachedResponse.data) else {
            return nil
        }

        memoryCache.setObject(image, forKey: url as NSURL)
        return image
    }

    func store(_ image: UIImage, data: Data, response: URLResponse, for url: URL) {
        memoryCache.setObject(image, forKey: url as NSURL)

        let request = URLRequest(url: url, cachePolicy: .returnCacheDataElseLoad)
        let cachedResponse = CachedURLResponse(response: response, data: data)
        URLCache.shared.storeCachedResponse(cachedResponse, for: request)
    }

    func markFailureIfNeeded(for url: URL) -> Bool {
        failedURLs.insert(url.absoluteString).inserted
    }
}

struct CachedRemoteImage<Content: View, Placeholder: View>: View {
    let urlString: String?
    let content: (Image) -> Content
    let placeholder: () -> Placeholder

    @State private var loadedImage: UIImage?

    init(
        urlString: String?,
        @ViewBuilder content: @escaping (Image) -> Content,
        @ViewBuilder placeholder: @escaping () -> Placeholder
    ) {
        self.urlString = urlString
        self.content = content
        self.placeholder = placeholder
    }

    var body: some View {
        Group {
            if let loadedImage {
                content(Image(uiImage: loadedImage))
            } else {
                placeholder()
            }
        }
        .task(id: sanitizedURL?.absoluteString) {
            await loadImage()
        }
    }

    private var sanitizedURL: URL? {
        Self.makeSanitizedURL(from: urlString)
    }

    @MainActor
    private func loadImage() async {
        guard let url = sanitizedURL else {
            loadedImage = nil
            return
        }

        RemoteImageCache.shared.configureSharedURLCacheIfNeeded()
        if let cachedImage = RemoteImageCache.shared.image(for: url) {
            loadedImage = cachedImage
            return
        }

        do {
            let (data, response) = try await URLSession.shared.data(from: url)
            guard let image = UIImage(data: data) else { return }

            RemoteImageCache.shared.store(image, data: data, response: response, for: url)
            loadedImage = image
        } catch {
            #if DEBUG
            if RemoteImageCache.shared.markFailureIfNeeded(for: url) {
                print("[ImageCache] Failed to load image: \(url.absoluteString) error=\(error)")
            }
            #endif
        }
    }

    private static func makeSanitizedURL(from rawValue: String?) -> URL? {
        guard let rawValue else { return nil }

        let trimmed = rawValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }

        if let directURL = URL(string: trimmed), directURL.scheme != nil {
            return directURL
        }

        guard let components = URLComponents(string: trimmed) else {
            return nil
        }

        let allowedPath = CharacterSet.urlPathAllowed.subtracting(.init(charactersIn: "#?"))
        let allowedQuery = CharacterSet.urlQueryAllowed

        let encodedPath = components.percentEncodedPath.isEmpty
            ? components.path.addingPercentEncoding(withAllowedCharacters: allowedPath) ?? components.path
            : components.percentEncodedPath
        let encodedQuery = components.percentEncodedQuery
            ?? components.query?.addingPercentEncoding(withAllowedCharacters: allowedQuery)

        var rebuilt = URLComponents()
        rebuilt.scheme = components.scheme
        rebuilt.host = components.host
        rebuilt.port = components.port
        rebuilt.user = components.user
        rebuilt.password = components.password
        rebuilt.percentEncodedPath = encodedPath
        rebuilt.percentEncodedQuery = encodedQuery
        rebuilt.fragment = components.fragment

        return rebuilt.url
    }
}

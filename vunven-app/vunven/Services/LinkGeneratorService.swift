import Foundation

struct LinkResult: Codable, Sendable {
    let url: String?
    let affiliateUrl: String?
    let shortUrl: String?
    let platform: String?
    let commission: Double?
    let productName: String?
    let productImage: String?
}

struct LinkGeneratorService {
    func generate(url: String, platform: String? = nil) async throws -> LinkResult {
        try await APIClient.shared.request(.generateLink(url: url, platform: platform))
    }
}

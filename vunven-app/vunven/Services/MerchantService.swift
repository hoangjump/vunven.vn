import Foundation

struct MerchantService {
    func getMerchants(page: Int = 1, limit: Int = 20, search: String? = nil, categoryId: Int? = nil) async throws -> [Merchant] {
        try await APIClient.shared.request(.merchants(page: page, limit: limit, search: search, categoryId: categoryId))
    }

    func getFeatured(limit: Int = 10) async throws -> [Merchant] {
        try await APIClient.shared.request(.featuredMerchants(limit: limit))
    }

    func getDetail(_ id: Int) async throws -> Merchant {
        try await APIClient.shared.request(.merchantDetail(id))
    }
}

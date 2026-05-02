import Foundation

struct APIResponse<T: Codable>: Codable {
    let success: Bool
    let data: T?
    let message: String?
    let error: String?
}

struct PaginationMeta: Codable {
    let total: Int
    let page: Int
    let limit: Int
    let totalPages: Int
    let hasNext: Bool
    let hasPrev: Bool
}

struct PaginatedResponse<T: Codable>: Codable {
    let data: [T]
    let meta: PaginationMeta
}

//
//  APIResponse.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct APIResponse<T: Codable>: Codable {
    let success: Bool
    let data: T?
    let message: String?
    let error: String?
    
    var hasData: Bool {
        data != nil
    }
}

// MARK: - Pagination Response
struct PaginationResponse<T: Codable>: Codable {
    let items: [T]
    let pagination: PaginationInfo
    
    enum CodingKeys: String, CodingKey {
        case items = "data"
        case pagination
    }
}

struct PaginationInfo: Codable {
    let page: Int
    let limit: Int
    let total: Int
    let totalPages: Int
    
    var hasNextPage: Bool {
        page < totalPages
    }
    
    var hasPreviousPage: Bool {
        page > 1
    }
}
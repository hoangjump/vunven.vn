//
//  APIError.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

enum APIError: LocalizedError {
    case invalidURL
    case invalidResponse
    case unauthorized
    case forbidden
    case notFound
    case clientError(String)
    case serverError
    case noInternet
    case timeout
    case decodingError
    case noData
    case unknown
    
    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "URL không hợp lệ"
        case .invalidResponse:
            return "Phản hồi không hợp lệ"
        case .unauthorized:
            return "Phiên đăng nhập hết hạn"
        case .forbidden:
            return "Bạn không có quyền thực hiện hành động này"
        case .notFound:
            return "Không tìm thấy tài nguyên"
        case .clientError(let message):
            return message
        case .serverError:
            return "Lỗi máy chủ. Vui lòng thử lại sau."
        case .noInternet:
            return "Không có kết nối mạng"
        case .timeout:
            return "Kết nối quá thời gian"
        case .decodingError:
            return "Lỗi xử lý dữ liệu"
        case .noData:
            return "Không có dữ liệu"
        case .unknown:
            return "Đã có lỗi xảy ra. Vui lòng thử lại."
        }
    }
    
    var isAuthError: Bool {
        switch self {
        case .unauthorized, .forbidden:
            return true
        default:
            return false
        }
    }
}
import Foundation

enum APIError: LocalizedError {
    case unauthorized
    case forbidden
    case notFound
    case serverError(Int)
    case networkError(Error)
    case decodingError(Error)
    case clientError(String)
    case accountDeletionScheduled(String)
    case unknown

    var errorDescription: String? {
        switch self {
        case .unauthorized:
            return "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại."
        case .forbidden:
            return "Bạn không có quyền truy cập."
        case .notFound:
            return "Không tìm thấy dữ liệu."
        case .serverError(let code):
            return "Lỗi máy chủ (\(code)). Vui lòng thử lại sau."
        case .networkError:
            return "Không thể kết nối. Kiểm tra internet và thử lại."
        case .decodingError:
            return "Lỗi xử lý dữ liệu."
        case .clientError(let message):
            return message
        case .accountDeletionScheduled(let message):
            return message
        case .unknown:
            return "Đã xảy ra lỗi. Vui lòng thử lại."
        }
    }
}

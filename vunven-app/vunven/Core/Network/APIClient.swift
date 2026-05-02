import Foundation

/// API client with automatic token refresh
@MainActor
final class APIClient {
    static let shared = APIClient()

    private let session: URLSession
    private let decoder: JSONDecoder
    private var refreshTask: Task<String, Error>?

    private init() {
        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = Config.requestTimeout
        config.httpAdditionalHeaders = [
            "X-Platform": Config.platform,
            "X-App-Brand": Config.brandId,
            "X-Source-App": Config.sourceApp,
            "Content-Type": "application/json",
            "Accept": "application/json",
        ]
        self.session = URLSession(configuration: config)
        self.decoder = JSONDecoder()
        self.decoder.nonConformingFloatDecodingStrategy = .convertFromString(
            positiveInfinity: "Infinity",
            negativeInfinity: "-Infinity",
            nan: "NaN"
        )
    }

    // MARK: - Public API

    func request<T: Codable>(_ endpoint: APIEndpoint) async throws -> T {
        let data = try await performRequest(endpoint, retry: true)

        do {
            let apiResponse = try decoder.decode(APIResponse<T>.self, from: data)
            if apiResponse.success, let responseData = apiResponse.data {
                return responseData
            }
            throw APIError.clientError(apiResponse.message ?? apiResponse.error ?? "Unknown error")
        } catch let error as APIError {
            throw error
        } catch let firstError {
            do {
                return try decoder.decode(T.self, from: data)
            } catch {
                #if DEBUG
                let json = String(data: data, encoding: .utf8) ?? "nil"
                print("[API] First decode error: \(firstError)")
                print("[API] Fallback decode error for \(endpoint.path): \(error)")
                print("[API] Raw response: \(json.prefix(1000))")
                #endif
                throw APIError.decodingError(firstError)
            }
        }
    }

    func requestVoid(_ endpoint: APIEndpoint) async throws {
        _ = try await performRequest(endpoint, retry: true)
    }

    func requestRaw<T: Codable>(_ endpoint: APIEndpoint) async throws -> APIResponse<T> {
        let data = try await performRequest(endpoint, retry: true)
        return try decoder.decode(APIResponse<T>.self, from: data)
    }

    /// Decode response directly (bypass APIResponse wrapper)
    /// For endpoints that return { success, shortLink, ... } without data wrapper
    func requestDirect<T: Codable>(_ endpoint: APIEndpoint) async throws -> T {
        let data = try await performRequest(endpoint, retry: true)
        return try decoder.decode(T.self, from: data)
    }

    func uploadAvatar(_ imageData: Data) async throws -> String {
        try await uploadFile(imageData, filename: "avatar.jpg", path: "/media/avatar")
    }

    func uploadImage(_ imageData: Data, filename: String = "photo.jpg") async throws -> String {
        try await uploadFile(imageData, filename: filename, path: "/media/upload")
    }

    private func uploadFile(_ imageData: Data, filename: String, path: String) async throws -> String {
        let endpoint = APIEndpoint(path: path, method: .post)
        guard let url = endpoint.url else { throw APIError.clientError("Invalid URL") }

        let boundary = UUID().uuidString
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue(Config.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(Config.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(Config.sourceApp, forHTTPHeaderField: "X-Source-App")

        if let token = KeychainService.shared.accessToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        var body = Data()
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"file\"; filename=\"\(filename)\"\r\n".data(using: .utf8)!)
        body.append("Content-Type: image/jpeg\r\n\r\n".data(using: .utf8)!)
        body.append(imageData)
        body.append("\r\n".data(using: .utf8)!)
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"type\"\r\n\r\n".data(using: .utf8)!)
        body.append("general\r\n".data(using: .utf8)!)
        body.append("--\(boundary)--\r\n".data(using: .utf8)!)

        request.httpBody = body

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200 || http.statusCode == 201 else {
            throw APIError.clientError("Upload failed")
        }

        struct UploadResponse: Codable {
            let success: Bool
            let data: UploadData?
        }
        struct UploadData: Codable {
            let url: String?
            let mediaId: Int?
        }

        let result = try JSONDecoder().decode(UploadResponse.self, from: data)
        guard let imageUrl = result.data?.url else {
            throw APIError.clientError("No URL in upload response")
        }
        return imageUrl
    }

    // MARK: - Private

    private func performRequest(_ endpoint: APIEndpoint, retry: Bool) async throws -> Data {
        guard let url = endpoint.url else {
            throw APIError.clientError("Invalid URL: \(endpoint.path)")
        }

        var request = URLRequest(url: url)
        request.httpMethod = endpoint.method.rawValue

        if let token = KeychainService.shared.accessToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        endpoint.headers?.forEach { field, value in
            request.setValue(value, forHTTPHeaderField: field)
        }
        request.setValue(Config.platform, forHTTPHeaderField: "X-Platform")
        request.setValue(Config.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(Config.sourceApp, forHTTPHeaderField: "X-Source-App")

        if let body = endpoint.body {
            request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        }

        #if DEBUG
        print("[API] \(endpoint.method.rawValue) \(endpoint.path)")
        #endif

        let data: Data
        let response: URLResponse

        do {
            (data, response) = try await session.data(for: request)
        } catch {
            throw APIError.networkError(error)
        }

        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.unknown
        }

        #if DEBUG
        print("[API] \(httpResponse.statusCode) \(endpoint.path)")
        #endif

        switch httpResponse.statusCode {
        case 200...299:
            return data

        case 401:
            if let deletionError = accountDeletionScheduledError(from: data) {
                throw deletionError
            }

            if retry, endpoint.retryOnUnauthorized {
                let newToken = try await refreshAccessToken()
                var retryRequest = request
                retryRequest.setValue("Bearer \(newToken)", forHTTPHeaderField: "Authorization")
                let (retryData, retryResponse) = try await session.data(for: retryRequest)
                guard let retryHttp = retryResponse as? HTTPURLResponse, retryHttp.statusCode == 200 else {
                    throw APIError.unauthorized
                }
                return retryData
            }
            throw APIError.unauthorized

        case 403:
            throw APIError.forbidden

        case 404:
            throw APIError.notFound

        default:
            #if DEBUG
            if let rawBody = String(data: data, encoding: .utf8), !rawBody.isEmpty {
                print("[API] Error body for \(endpoint.path): \(rawBody.prefix(1500))")
            }
            #endif

            let message = extractErrorMessage(from: data)
            if let deletionError = accountDeletionScheduledError(from: data, message: message) {
                throw deletionError
            }

            if let message {
                throw APIError.clientError(message)
            }
            throw APIError.serverError(httpResponse.statusCode)
        }
    }

    private func accountDeletionScheduledError(from data: Data, message: String? = nil) -> APIError? {
        let resolvedMessage = message ?? extractErrorMessage(from: data)
        if extractAccountStatus(from: data) == "deletion_scheduled" {
            return .accountDeletionScheduled(
                resolvedMessage ?? "Tài khoản đang trong thời gian chờ xóa. Bạn có thể hủy xóa để đăng nhập lại."
            )
        }

        let normalized = (resolvedMessage ?? "").lowercased()
        if normalized.contains("scheduled for deletion") || normalized.contains("chờ xóa") {
            return .accountDeletionScheduled(
                resolvedMessage ?? "Tài khoản đang trong thời gian chờ xóa. Bạn có thể hủy xóa để đăng nhập lại."
            )
        }

        return nil
    }

    private func extractAccountStatus(from data: Data) -> String? {
        guard let object = try? JSONSerialization.jsonObject(with: data) else {
            return nil
        }
        return findStringValue(forKey: "accountStatus", in: object)
    }

    private func findStringValue(forKey searchKey: String, in value: Any) -> String? {
        if let dict = value as? [String: Any] {
            if let direct = dict[searchKey] as? String {
                return direct
            }
            for item in dict.values {
                if let found = findStringValue(forKey: searchKey, in: item) {
                    return found
                }
            }
        }

        if let array = value as? [Any] {
            for item in array {
                if let found = findStringValue(forKey: searchKey, in: item) {
                    return found
                }
            }
        }

        return nil
    }

    private func extractErrorMessage(from data: Data) -> String? {
        if let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            if let details = stringifyErrorField(object["details"]) {
                return details
            }

            if let message = stringifyErrorField(object["message"]) {
                return message
            }

            if let error = stringifyErrorField(object["error"]) {
                return error
            }
        }

        if let apiError = try? decoder.decode(APIResponse<String>.self, from: data),
           let message = apiError.message ?? apiError.error,
           !message.isEmpty {
            return message
        }

        return nil
    }

    private func stringifyErrorField(_ value: Any?) -> String? {
        switch value {
        case let string as String:
            return string.isEmpty ? nil : string
        case let strings as [String]:
            return strings.joined(separator: "\n")
        case let array as [Any]:
            let parts = array.compactMap { stringifyErrorField($0) }
            return parts.isEmpty ? nil : parts.joined(separator: "\n")
        case let dict as [String: Any]:
            let parts = dict.compactMap { entry -> String? in
                let (key, itemValue) = entry
                guard let rendered = stringifyErrorField(itemValue) else { return nil }
                return "\(key): \(rendered)"
            }
            return parts.isEmpty ? nil : parts.joined(separator: "\n")
        default:
            return nil
        }
    }

    private func refreshAccessToken() async throws -> String {
        if let existingTask = refreshTask {
            return try await existingTask.value
        }

        guard let refreshToken = KeychainService.shared.refreshToken else {
            throw APIError.unauthorized
        }

        let task = Task<String, Error> {
            defer { Task { @MainActor in self.refreshTask = nil } }

            let endpoint = APIEndpoint.refreshToken(refreshToken)
            guard let url = endpoint.url else { throw APIError.unauthorized }

            var request = URLRequest(url: url)
            request.httpMethod = endpoint.method.rawValue
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            if let body = endpoint.body {
                request.httpBody = try? JSONSerialization.data(withJSONObject: body)
            }

            let (data, response) = try await session.data(for: request)
            guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
                await MainActor.run {
                    KeychainService.shared.clearTokens()
                    SharedSessionStore.clear()
                }
                throw APIError.unauthorized
            }

            let apiResponse = try await MainActor.run {
                try self.decoder.decode(APIResponse<AuthResponse>.self, from: data)
            }
            guard let authData = apiResponse.data else {
                await MainActor.run {
                    KeychainService.shared.clearTokens()
                    SharedSessionStore.clear()
                }
                throw APIError.unauthorized
            }

            await MainActor.run {
                KeychainService.shared.accessToken = authData.accessToken
                KeychainService.shared.refreshToken = authData.refreshToken
                SharedSessionStore.save(
                    accessToken: authData.accessToken,
                    refreshToken: authData.refreshToken
                )
            }

            return authData.accessToken
        }

        refreshTask = task
        return try await task.value
    }
}

//
//  APIClient.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

actor APIClient {
    static let shared = APIClient()
    
    private let baseURL: String
    private let session: URLSession
    private let decoder: JSONDecoder
    
    private init() {
        self.baseURL = Config.apiBaseURL
        let configuration = URLSessionConfiguration.default
        configuration.timeoutIntervalForRequest = Config.requestTimeout
        configuration.timeoutIntervalForResource = Config.requestTimeout
        self.session = URLSession(configuration: configuration)
        self.decoder = JSONDecoder()
        self.decoder.dateDecodingStrategy = .iso8601
    }
    
    func request<T: Codable>(_ endpoint: APIEndpoint) async throws -> T {
        let urlRequest = try buildRequest(for: endpoint)
        
        let (data, response) = try await session.data(for: urlRequest)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        
        // Log response for debugging
        #if DEBUG
        if let jsonString = String(data: data, encoding: .utf8) {
            print("📡 Response: \(jsonString)")
        }
        #endif
        
        switch httpResponse.statusCode {
        case 200...299:
            // Try to decode as APIResponse wrapper first
            if let apiResponse = try? decoder.decode(APIResponse<T>.self, from: data) {
                if apiResponse.success, let data = apiResponse.data {
                    return data
                } else if let error = apiResponse.error {
                    throw APIError.clientError(error)
                } else {
                    throw APIError.noData
                }
            }
            // Try to decode directly if no wrapper
            return try decoder.decode(T.self, from: data)
            
        case 401:
            if endpoint.requiresAuth {
                try await refreshTokenAndRetry()
                return try await request(endpoint)
            }
            throw APIError.unauthorized
            
        case 403:
            throw APIError.forbidden
            
        case 404:
            throw APIError.notFound
            
        case 400...499:
            if let errorResponse = try? decoder.decode(APIResponse<String>.self, from: data) {
                if let error = errorResponse.error ?? errorResponse.message {
                    throw APIError.clientError(error)
                }
            }
            throw APIError.clientError("Yêu cầu không hợp lệ")
            
        case 500...599:
            throw APIError.serverError
            
        default:
            throw APIError.unknown
        }
    }
    
    func requestVoid(_ endpoint: APIEndpoint) async throws {
        let _: EmptyResponse = try await request(endpoint)
    }
    
    private func buildRequest(for endpoint: APIEndpoint) throws -> URLRequest {
        let urlString = baseURL + endpoint.path
        
        guard var urlComponents = URLComponents(string: urlString) else {
            throw APIError.invalidURL
        }
        
        // Add query parameters
        if let queryParameters = endpoint.queryParameters {
            var queryItems: [URLQueryItem] = []
            for (key, value) in queryParameters {
                let stringValue = "\(value)"
                if !stringValue.isEmpty {
                    queryItems.append(URLQueryItem(name: key, value: stringValue))
                }
            }
            urlComponents.queryItems = queryItems.isEmpty ? nil : queryItems
        }
        
        guard let url = urlComponents.url else {
            throw APIError.invalidURL
        }
        
        var request = URLRequest(url: url)
        request.httpMethod = endpoint.method
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        
        // Add authorization header
        if endpoint.requiresAuth {
            if let token = try? KeychainService.shared.getAccessToken() {
                request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            }
        }
        
        // Add body for POST/PUT requests
        if let body = endpoint.body {
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        
        // Log request for debugging
        #if DEBUG
        print("📤 Request: \(endpoint.method) \(urlString)")
        if let body = endpoint.body {
            print("   Body: \(body)")
        }
        #endif
        
        return request
    }
    
    private func refreshTokenAndRetry() async throws {
        guard let refreshToken = try? KeychainService.shared.getRefreshToken() else {
            throw APIError.unauthorized
        }
        
        let endpoint = APIEndpoint.refresh(refreshToken: refreshToken)
        let request = try buildRequest(for: endpoint)
        
        let (data, response) = try await session.data(for: request)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        
        guard httpResponse.statusCode == 200 else {
            // Refresh failed, clear tokens and force logout
            try? KeychainService.shared.clearTokens()
            throw APIError.unauthorized
        }
        
        let authResponse: AuthTokens = try decoder.decode(AuthTokens.self, from: data)
        try KeychainService.shared.saveTokens(authResponse)
    }
}

// MARK: - Empty Response for void requests
struct EmptyResponse: Codable {}
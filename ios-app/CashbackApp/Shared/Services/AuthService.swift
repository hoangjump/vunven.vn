//
//  AuthService.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

protocol AuthServiceProtocol {
    func login(email: String, password: String) async throws -> AuthResponse
    func register(email: String, password: String, fullName: String, phone: String?, referralCode: String?) async throws -> AuthResponse
    func logout() async throws
    func resetPassword(email: String) async throws
    func googleLogin(accessToken: String) async throws -> AuthResponse
    func facebookLogin(accessToken: String) async throws -> AuthResponse
    func getProfile() async throws -> User
}

final class AuthService: AuthServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func login(email: String, password: String) async throws -> AuthResponse {
        return try await apiClient.request(APIEndpoint.login(email: email, password: password))
    }
    
    func register(email: String, password: String, fullName: String, phone: String?, referralCode: String?) async throws -> AuthResponse {
        return try await apiClient.request(APIEndpoint.register(
            email: email,
            password: password,
            fullName: fullName,
            phone: phone,
            referralCode: referralCode
        ))
    }
    
    func logout() async throws {
        try await apiClient.requestVoid(APIEndpoint.logout)
    }
    
    func resetPassword(email: String) async throws {
        let response: APIResponse<String> = try await apiClient.request(APIEndpoint.resetPassword(email: email))
        if !response.success {
            throw APIError.clientError(response.message ?? "Không thể reset mật khẩu")
        }
    }
    
    func googleLogin(accessToken: String) async throws -> AuthResponse {
        return try await apiClient.request(APIEndpoint.googleLogin(accessToken: accessToken))
    }
    
    func facebookLogin(accessToken: String) async throws -> AuthResponse {
        return try await apiClient.request(APIEndpoint.facebookLogin(accessToken: accessToken))
    }
    
    func getProfile() async throws -> User {
        return try await apiClient.request(APIEndpoint.getProfile)
    }
}

struct AuthResponse: Codable {
    let user: User
    let tokens: AuthTokens
}
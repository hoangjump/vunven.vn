//
//  AuthManager.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation
import Combine

@MainActor
class AuthManager: ObservableObject {
    static let shared = AuthManager()
    
    @Published var isAuthenticated = false
    @Published var currentUser: User?
    
    private let keychainService = KeychainService.shared
    private let authService: AuthServiceProtocol = AuthService()
    
    private var cancellables = Set<AnyCancellable>()
    
    private init() {
        checkAuthenticationStatus()
    }
    
    private func checkAuthenticationStatus() {
        isAuthenticated = keychainService.isLoggedIn
        if isAuthenticated {
            Task {
                await loadCurrentUser()
            }
        }
    }
    
    func login(user: User, tokens: AuthTokens) async throws {
        try keychainService.saveTokens(tokens)
        currentUser = user
        isAuthenticated = true
    }
    
    func logout() async {
        do {
            try await authService.logout()
        } catch {
            print("Logout API call failed: \(error)")
        }
        
        try? keychainService.clearTokens()
        currentUser = nil
        isAuthenticated = false
    }
    
    private func loadCurrentUser() async {
        do {
            currentUser = try await authService.getProfile()
        } catch {
            print("Failed to load current user: \(error)")
            // If loading user fails, token might be invalid
            if let apiError = error as? APIError, apiError.isAuthError {
                await logout()
            }
        }
    }
    
    func refreshUserInfo() async {
        await loadCurrentUser()
    }
}
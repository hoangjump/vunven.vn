//
//  LoginViewModel.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

@MainActor
final class LoginViewModel: ObservableObject {
    // MARK: - Published Properties
    @Published var email = ""
    @Published var password = ""
    @Published var isLoading = false
    @Published var showError = false
    @Published var errorMessage = ""
    @Published var isLoggedIn = false
    
    // MARK: - Dependencies
    private let authService: AuthServiceProtocol
    private let authManager: AuthManager
    
    // MARK: - Init
    init(
        authService: AuthServiceProtocol? = nil,
        authManager: AuthManager? = nil
    ) {
        self.authService = authService ?? Container.shared.authService
        self.authManager = authManager ?? AuthManager.shared
    }
    
    // MARK: - Public Methods
    func login() async {
        do {
            try validateInput()
            
            isLoading = true
            defer { isLoading = false }
            
            let response = try await authService.login(email: email, password: password)
            try await authManager.login(user: response.user, tokens: response.tokens)
            
            isLoggedIn = true
        } catch {
            handleError(error)
        }
    }
    
    // MARK: - Private Methods
    private func validateInput() throws {
        try Validators.validateEmail(email)
        try Validators.validatePassword(password)
    }
    
    private func handleError(_ error: Error) {
        if let validationError = error as? ValidationError {
            errorMessage = validationError.localizedDescription
        } else if let apiError = error as? APIError {
            errorMessage = apiError.localizedDescription
        } else {
            errorMessage = "Đã có lỗi xảy ra. Vui lòng thử lại."
        }
        showError = true
    }
}
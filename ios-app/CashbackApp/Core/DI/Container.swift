//
//  Container.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

@MainActor
final class Container {
    static let shared = Container()
    
    // Core
    let apiClient = APIClient.shared
    let keychainService = KeychainService.shared
    let authManager = AuthManager.shared
    let networkMonitor = NetworkMonitor.shared
    
    // Services
    lazy var authService: AuthServiceProtocol = AuthService()
    lazy var userService: UserServiceProtocol = UserService()
    lazy var cashbackService: CashbackServiceProtocol = CashbackService()
    lazy var withdrawalService: WithdrawalServiceProtocol = WithdrawalService()
    lazy var linkService: LinkServiceProtocol = LinkService()
    lazy var bankAccountService: BankAccountServiceProtocol = BankAccountService()
    lazy var referralService: ReferralServiceProtocol = ReferralService()
    lazy var notificationService: NotificationServiceProtocol = NotificationService()
    
    private init() {}
    
    #if DEBUG
    func reset() {
        // Reset for testing
    }
    #endif
}
//
//  DashboardViewModel.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

@MainActor
final class DashboardViewModel: ObservableObject {
    // MARK: - Published Properties
    @Published var user: User?
    @Published var balance: BalanceInfo?
    @Published var transactions: [Transaction] = []
    @Published var isLoading = false
    @Published var error: Error?
    
    // MARK: - Dependencies
    private let userService: UserServiceProtocol
    private let cashbackService: CashbackServiceProtocol
    private let authManager: AuthManager
    
    // MARK: - Init
    init(
        userService: UserServiceProtocol? = nil,
        cashbackService: CashbackServiceProtocol? = nil,
        authManager: AuthManager? = nil
    ) {
        self.userService = userService ?? Container.shared.userService
        self.cashbackService = cashbackService ?? Container.shared.cashbackService
        self.authManager = authManager ?? AuthManager.shared
    }
    
    // MARK: - Public Methods
    func loadData() async {
        isLoading = true
        defer { isLoading = false }
        
        do {
            async let userTask = userService.getProfile()
            async let balanceTask = userService.getBalance()
            async let transactionsTask = cashbackService.getTransactions(page: 1, limit: 5, status: nil)
            
            let (user, balance, transactions) = try await (userTask, balanceTask, transactionsTask)
            
            self.user = user
            self.balance = balance
            self.transactions = transactions.items
        } catch {
            self.error = error
        }
    }
    
    func logout() async {
        await authManager.logout()
    }
}
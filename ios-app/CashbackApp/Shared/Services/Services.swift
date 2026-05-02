//
//  Services.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

// MARK: - UserService
protocol UserServiceProtocol {
    func getProfile() async throws -> User
    func updateProfile(fullName: String?, phone: String?) async throws -> User
    func getBalance() async throws -> BalanceInfo
    func getRank() async throws -> UserRankInfo
}

final class UserService: UserServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getProfile() async throws -> User {
        return try await apiClient.request(APIEndpoint.getProfile)
    }
    
    func updateProfile(fullName: String?, phone: String?) async throws -> User {
        return try await apiClient.request(APIEndpoint.updateProfile(fullName: fullName, phone: phone))
    }
    
    func getBalance() async throws -> BalanceInfo {
        return try await apiClient.request(APIEndpoint.getBalance)
    }
    
    func getRank() async throws -> UserRankInfo {
        return try await apiClient.request(APIEndpoint.getRank)
    }
}

struct BalanceInfo: Codable {
    let availableBalance: Decimal
    let pendingBalance: Decimal
    let totalEarned: Decimal
    let totalWithdrawn: Decimal
    
    enum CodingKeys: String, CodingKey {
        case availableBalance = "available_balance"
        case pendingBalance = "pending_balance"
        case totalEarned = "total_earned"
        case totalWithdrawn = "total_withdrawn"
    }
}

// MARK: - CashbackService
protocol CashbackServiceProtocol {
    func getTransactions(page: Int, limit: Int, status: String?) async throws -> PaginationResponse<Transaction>
    func getCashbackOffers() async throws -> [CashbackOffer]
}

final class CashbackService: CashbackServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getTransactions(page: Int, limit: Int, status: String?) async throws -> PaginationResponse<Transaction> {
        return try await apiClient.request(APIEndpoint.getTransactions(page: page, limit: limit, status: status))
    }
    
    func getCashbackOffers() async throws -> [CashbackOffer] {
        return try await apiClient.request(APIEndpoint.getCashbackOffers)
    }
}

// MARK: - LinkService
protocol LinkServiceProtocol {
    func generateShopeeLink(url: String) async throws -> GeneratedLink
    func generateTikTokLink(url: String) async throws -> GeneratedLink
    func generateLazadaLink(url: String) async throws -> GeneratedLink
    func getShortURLs() async throws -> [ShortURL]
    func getURLAnalytics(shortCode: String) async throws -> URLAnalytics
    func createShortURL(originalURL: String, title: String?) async throws -> ShortURL
}

final class LinkService: LinkServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func generateShopeeLink(url: String) async throws -> GeneratedLink {
        return try await apiClient.request(APIEndpoint.generateShopeeLink(url: url))
    }
    
    func generateTikTokLink(url: String) async throws -> GeneratedLink {
        return try await apiClient.request(APIEndpoint.generateTikTokLink(url: url))
    }
    
    func generateLazadaLink(url: String) async throws -> GeneratedLink {
        return try await apiClient.request(APIEndpoint.generateLazadaLink(url: url))
    }
    
    func getShortURLs() async throws -> [ShortURL] {
        return try await apiClient.request(APIEndpoint.getShortURLs)
    }
    
    func getURLAnalytics(shortCode: String) async throws -> URLAnalytics {
        return try await apiClient.request(APIEndpoint.getURLAnalytics(shortCode: shortCode))
    }
    
    func createShortURL(originalURL: String, title: String?) async throws -> ShortURL {
        return try await apiClient.request(APIEndpoint.createShortURL(originalURL: originalURL, title: title))
    }
}

struct GeneratedLink: Codable {
    let originalUrl: String
    let affiliateUrl: String
    let shortUrl: String
    
    enum CodingKeys: String, CodingKey {
        case originalUrl = "original_url"
        case affiliateUrl = "affiliate_url"
        case shortUrl = "short_url"
    }
}

// MARK: - WithdrawalService
protocol WithdrawalServiceProtocol {
    func getWithdrawalMethods() async throws -> [WithdrawalMethod]
    func requestWithdrawal(amount: Decimal, method: String, bankAccountId: Int?) async throws -> Withdrawal
    func getWithdrawalHistory(page: Int, limit: Int, status: String?) async throws -> PaginationResponse<Withdrawal>
}

final class WithdrawalService: WithdrawalServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getWithdrawalMethods() async throws -> [WithdrawalMethod] {
        return try await apiClient.request(APIEndpoint.getWithdrawalMethods)
    }
    
    func requestWithdrawal(amount: Decimal, method: String, bankAccountId: Int?) async throws -> Withdrawal {
        return try await apiClient.request(APIEndpoint.requestWithdrawal(amount: amount, method: method, bankAccountId: bankAccountId))
    }
    
    func getWithdrawalHistory(page: Int, limit: Int, status: String?) async throws -> PaginationResponse<Withdrawal> {
        return try await apiClient.request(APIEndpoint.getWithdrawalHistory(page: page, limit: limit, status: status))
    }
}

// MARK: - BankAccountService
protocol BankAccountServiceProtocol {
    func getBankAccounts() async throws -> [BankAccount]
    func addBankAccount(bankCode: String, accountNumber: String, accountName: String) async throws -> BankAccount
    func deleteBankAccount(id: Int) async throws
}

final class BankAccountService: BankAccountServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getBankAccounts() async throws -> [BankAccount] {
        return try await apiClient.request(APIEndpoint.getBankAccounts)
    }
    
    func addBankAccount(bankCode: String, accountNumber: String, accountName: String) async throws -> BankAccount {
        return try await apiClient.request(APIEndpoint.addBankAccount(bankCode: bankCode, accountNumber: accountNumber, accountName: accountName))
    }
    
    func deleteBankAccount(id: Int) async throws {
        try await apiClient.requestVoid(APIEndpoint.deleteBankAccount(id: id))
    }
}

// MARK: - ReferralService
protocol ReferralServiceProtocol {
    func getReferralStats() async throws -> ReferralStats
    func getReferralEarnings(page: Int, limit: Int) async throws -> PaginationResponse<ReferralEarning>
}

final class ReferralService: ReferralServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getReferralStats() async throws -> ReferralStats {
        return try await apiClient.request(APIEndpoint.getReferralStats)
    }
    
    func getReferralEarnings(page: Int, limit: Int) async throws -> PaginationResponse<ReferralEarning> {
        return try await apiClient.request(APIEndpoint.getReferralEarnings(page: page, limit: limit))
    }
}

// MARK: - NotificationService
protocol NotificationServiceProtocol {
    func getNotifications(page: Int, limit: Int, unreadOnly: Bool) async throws -> NotificationListResponse
    func markAsRead(id: Int) async throws
    func markAllAsRead() async throws
}

final class NotificationService: NotificationServiceProtocol {
    private let apiClient: APIClient
    
    init(apiClient: APIClient = .shared) {
        self.apiClient = apiClient
    }
    
    func getNotifications(page: Int, limit: Int, unreadOnly: Bool) async throws -> NotificationListResponse {
        return try await apiClient.request(APIEndpoint.getNotifications(page: page, limit: limit, unreadOnly: unreadOnly))
    }
    
    func markAsRead(id: Int) async throws {
        try await apiClient.requestVoid(APIEndpoint.markNotificationAsRead(id: id))
    }
    
    func markAllAsRead() async throws {
        try await apiClient.requestVoid(APIEndpoint.markAllNotificationsAsRead)
    }
}

struct NotificationListResponse: Codable {
    let notifications: [AppNotification]
    let unreadCount: Int
    
    enum CodingKeys: String, CodingKey {
        case notifications
        case unreadCount = "unread_count"
    }
}
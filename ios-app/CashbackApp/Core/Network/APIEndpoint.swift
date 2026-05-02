//
//  APIEndpoint.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

enum APIEndpoint {
    // MARK: - Auth
    case login(email: String, password: String)
    case register(email: String, password: String, fullName: String, phone: String?, referralCode: String?)
    case logout
    case refresh(refreshToken: String)
    case resetPassword(email: String)
    case googleLogin(accessToken: String)
    case facebookLogin(accessToken: String)
    
    // MARK: - User
    case getProfile
    case updateProfile(fullName: String?, phone: String?)
    case getBalance
    case getRank
    
    // MARK: - Cashback
    case getTransactions(page: Int, limit: Int, status: String?)
    case getCashbackOffers
    
    // MARK: - Link Generator
    case generateShopeeLink(url: String)
    case generateTikTokLink(url: String)
    case generateLazadaLink(url: String)
    
    // MARK: - URL Shortener
    case createShortURL(originalURL: String, title: String?)
    case getShortURLs
    case getURLAnalytics(shortCode: String)
    
    // MARK: - Withdrawal
    case getWithdrawalMethods
    case requestWithdrawal(amount: Decimal, method: String, bankAccountId: Int?)
    case getWithdrawalHistory(page: Int, limit: Int, status: String?)
    
    // MARK: - Bank Accounts
    case getBankAccounts
    case addBankAccount(bankCode: String, accountNumber: String, accountName: String)
    case deleteBankAccount(id: Int)
    
    // MARK: - Referral
    case getReferralStats
    case getReferralEarnings(page: Int, limit: Int)
    
    // MARK: - Notifications
    case getNotifications(page: Int, limit: Int, unreadOnly: Bool)
    case markNotificationAsRead(id: Int)
    case markAllNotificationsAsRead
    
    // MARK: - Merchants
    case getMerchants(categoryId: Int?, search: String?, page: Int, limit: Int)
    case getFeaturedMerchants
    case getMerchantBySlug(slug: String)
    
    // MARK: - Categories
    case getCategories
}

extension APIEndpoint {
    var path: String {
        switch self {
        // Auth
        case .login: return "/auth/login"
        case .register: return "/auth/register"
        case .logout: return "/auth/logout"
        case .refresh: return "/auth/refresh"
        case .resetPassword: return "/auth/reset-password"
        case .googleLogin: return "/auth/google"
        case .facebookLogin: return "/auth/facebook"
            
        // User
        case .getProfile: return "/users/me"
        case .updateProfile: return "/users/me"
        case .getBalance: return "/users/balance"
        case .getRank: return "/users/rank"
            
        // Cashback
        case .getTransactions: return "/cashback/transactions"
        case .getCashbackOffers: return "/cashback/offers"
            
        // Link Generator
        case .generateShopeeLink: return "/shopee/generate-link"
        case .generateTikTokLink: return "/tiktokshop/generate-link"
        case .generateLazadaLink: return "/lazada/generate-link"
            
        // URL Shortener
        case .createShortURL: return "/url-shortener"
        case .getShortURLs: return "/url-shortener"
        case .getURLAnalytics(let shortCode): return "/url-shortener/\(shortCode)/analytics"
            
        // Withdrawal
        case .getWithdrawalMethods: return "/withdrawal/methods"
        case .requestWithdrawal: return "/withdrawal/request"
        case .getWithdrawalHistory: return "/withdrawal/history"
            
        // Bank Accounts
        case .getBankAccounts: return "/bank-accounts"
        case .addBankAccount: return "/bank-accounts"
        case .deleteBankAccount(let id): return "/bank-accounts/\(id)"
            
        // Referral
        case .getReferralStats: return "/referral/stats"
        case .getReferralEarnings: return "/referral/earnings"
            
        // Notifications
        case .getNotifications: return "/api/notifications"
        case .markNotificationAsRead(let id): return "/api/notifications/\(id)/read"
        case .markAllNotificationsAsRead: return "/api/notifications/read-all"
            
        // Merchants
        case .getMerchants: return "/merchants"
        case .getFeaturedMerchants: return "/merchants/featured"
        case .getMerchantBySlug(let slug): return "/merchants/\(slug)"
            
        // Categories
        case .getCategories: return "/categories"
        }
    }
    
    var method: String {
        switch self {
        case .login, .register, .logout, .refresh, .resetPassword, .googleLogin, .facebookLogin,
             .generateShopeeLink, .generateTikTokLink, .generateLazadaLink,
             .createShortURL,
             .requestWithdrawal,
             .addBankAccount,
             .markNotificationAsRead, .markAllNotificationsAsRead:
            return "POST"
        case .updateProfile:
            return "PUT"
        case .deleteBankAccount:
            return "DELETE"
        default:
            return "GET"
        }
    }
    
    var requiresAuth: Bool {
        switch self {
        case .login, .register, .resetPassword, .googleLogin, .facebookLogin:
            return false
        default:
            return true
        }
    }
    
    var queryParameters: [String: Any]? {
        switch self {
        case .getTransactions(let page, let limit, let status):
            var params: [String: Any] = ["page": page, "limit": limit]
            if let status = status {
                params["status"] = status
            }
            return params
            
        case .getShortURLs:
            return nil
            
        case .getNotifications(let page, let limit, let unreadOnly):
            var params: [String: Any] = ["page": page, "limit": limit]
            if unreadOnly {
                params["unread_only"] = true
            }
            return params
            
        case .getWithdrawalHistory(let page, let limit, let status):
            var params: [String: Any] = ["page": page, "limit": limit]
            if let status = status {
                params["status"] = status
            }
            return params
            
        case .getMerchants(let categoryId, let search, let page, let limit):
            var params: [String: Any] = ["page": page, "limit": limit]
            if let categoryId = categoryId {
                params["category_id"] = categoryId
            }
            if let search = search {
                params["search"] = search
            }
            return params
            
        case .getFeaturedMerchants:
            return nil
            
        case .getURLAnalytics:
            return nil
            
        case .getReferralEarnings(let page, let limit):
            return ["page": page, "limit": limit]
            
        default:
            return nil
        }
    }
    
    var body: [String: Any]? {
        switch self {
        case .login(let email, let password):
            return ["email": email, "password": password]
            
        case .register(let email, let password, let fullName, let phone, let referralCode):
            var body: [String: Any] = [
                "email": email,
                "password": password,
                "full_name": fullName
            ]
            if let phone = phone {
                body["phone"] = phone
            }
            if let referralCode = referralCode {
                body["referral_code"] = referralCode
            }
            return body
            
        case .refresh(let refreshToken):
            return ["refresh_token": refreshToken]
            
        case .resetPassword(let email):
            return ["email": email]
            
        case .googleLogin(let accessToken):
            return ["access_token": accessToken]
            
        case .facebookLogin(let accessToken):
            return ["access_token": accessToken]
            
        case .updateProfile(let fullName, let phone):
            var body: [String: Any] = [:]
            if let fullName = fullName {
                body["full_name"] = fullName
            }
            if let phone = phone {
                body["phone"] = phone
            }
            return body
            
        case .generateShopeeLink(let url),
             .generateTikTokLink(let url),
             .generateLazadaLink(let url):
            return ["url": url]
            
        case .createShortURL(let originalURL, let title):
            var body: [String: Any] = ["original_url": originalURL]
            if let title = title {
                body["title"] = title
            }
            return body
            
        case .requestWithdrawal(let amount, let method, let bankAccountId):
            var body: [String: Any] = [
                "amount": NSDecimalNumber(decimal: amount).doubleValue,
                "method": method
            ]
            if let bankAccountId = bankAccountId {
                body["bank_account_id"] = bankAccountId
            }
            return body
            
        case .addBankAccount(let bankCode, let accountNumber, let accountName):
            return [
                "bank_code": bankCode,
                "account_number": accountNumber,
                "account_name": accountName
            ]
            
        default:
            return nil
        }
    }
}
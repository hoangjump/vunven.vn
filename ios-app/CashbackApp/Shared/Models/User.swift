//
//  User.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

// MARK: - User Model
struct User: Codable, Identifiable {
    let id: Int
    let email: String
    let fullName: String?
    let phone: String?
    let balance: Decimal
    let pendingBalance: Decimal?
    let referralCode: String?
    let isVerified: Bool
    let avatarUrl: String?
    let rank: Rank?
    let createdAt: Date
    
    enum CodingKeys: String, CodingKey {
        case id = "user_id"
        case email
        case fullName = "full_name"
        case phone
        case balance
        case pendingBalance = "pending_balance"
        case referralCode = "referral_code"
        case isVerified = "is_verified"
        case avatarUrl = "avatar_url"
        case rank
        case createdAt = "created_at"
    }
    
    var displayName: String {
        fullName ?? email.components(separatedBy: "@").first ?? "User"
    }
    
    var canWithdraw: Bool {
        balance >= 50000
    }
}

// MARK: - Auth Tokens
struct AuthTokens: Codable {
    let accessToken: String
    let refreshToken: String
    let expiresIn: Int
    
    enum CodingKeys: String, CodingKey {
        case accessToken = "access_token"
        case refreshToken = "refresh_token"
        case expiresIn = "expires_in"
    }
}
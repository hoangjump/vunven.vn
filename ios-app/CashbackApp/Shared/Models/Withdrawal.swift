//
//  Withdrawal.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct Withdrawal: Codable, Identifiable {
    let id: Int
    let amount: Decimal
    let method: String
    let status: WithdrawalStatus
    let bankName: String?
    let accountNumber: String?
    let requestedAt: Date
    let completedAt: Date?
    
    enum CodingKeys: String, CodingKey {
        case id = "withdrawal_id"
        case amount
        case method
        case status
        case bankName = "bank_name"
        case accountNumber = "account_number"
        case requestedAt = "requested_at"
        case completedAt = "completed_at"
    }
    
    var maskedAccountNumber: String? {
        guard let accountNumber = accountNumber, accountNumber.count >= 4 else { return accountNumber }
        let suffix = String(accountNumber.suffix(4))
        return "****\(suffix)"
    }
}

enum WithdrawalStatus: String, Codable, CaseIterable {
    case pending
    case processing
    case completed
    case rejected
    
    var displayName: String {
        switch self {
        case .pending: return "Đang chờ"
        case .processing: return "Đang xử lý"
        case .completed: return "Hoàn thành"
        case .rejected: return "Bị từ chối"
        }
    }
    
    var color: String {
        switch self {
        case .pending: return "orange"
        case .processing: return "blue"
        case .completed: return "green"
        case .rejected: return "red"
        }
    }
}

struct ReferralStats: Codable {
    let referralCode: String
    let referralLink: String
    let totalReferrals: Int
    let activeReferrals: Int
    let totalEarnings: Decimal
    let pendingEarnings: Decimal
    let commissionRate: Int
    
    enum CodingKeys: String, CodingKey {
        case referralCode = "referral_code"
        case referralLink = "referral_link"
        case totalReferrals = "total_referrals"
        case activeReferrals = "active_referrals"
        case totalEarnings = "total_earnings"
        case pendingEarnings = "pending_earnings"
        case commissionRate = "commission_rate"
    }
}

struct ReferralEarning: Codable, Identifiable {
    let id: Int
    let referredUser: String
    let amount: Decimal
    let status: String
    let earnedAt: Date
    
    enum CodingKeys: String, CodingKey {
        case id
        case referredUser = "referred_user"
        case amount
        case status
        case earnedAt = "earned_at"
    }
}
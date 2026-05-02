//
//  Transaction.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct Transaction: Codable, Identifiable {
    let id: Int
    let orderId: String
    let merchant: Merchant
    let orderAmount: Decimal
    let cashbackAmount: Decimal
    let status: TransactionStatus
    let purchaseDate: Date
    let estimatedApprovalDate: Date?
    
    enum CodingKeys: String, CodingKey {
        case id = "transaction_id"
        case orderId = "order_id"
        case merchant
        case orderAmount = "order_amount"
        case cashbackAmount = "cashback_amount"
        case status
        case purchaseDate = "purchase_date"
        case estimatedApprovalDate = "estimated_approval"
    }
}

enum TransactionStatus: String, Codable, CaseIterable {
    case pending
    case confirmed
    case approved
    case paid
    case rejected
    
    var displayName: String {
        switch self {
        case .pending: return "Đang chờ"
        case .confirmed: return "Đã xác nhận"
        case .approved: return "Đã duyệt"
        case .paid: return "Đã trả"
        case .rejected: return "Bị từ chối"
        }
    }
    
    var color: String {
        switch self {
        case .pending: return "orange"
        case .confirmed: return "blue"
        case .approved: return "green"
        case .paid: return "green"
        case .rejected: return "red"
        }
    }
}
//
//  BankAccount.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct BankAccount: Codable, Identifiable {
    let id: Int
    let bankCode: String
    let bankName: String
    let accountNumber: String
    let accountName: String
    let isDefault: Bool
    
    enum CodingKeys: String, CodingKey {
        case id
        case bankCode = "bank_code"
        case bankName = "bank_name"
        case accountNumber = "account_number"
        case accountName = "account_name"
        case isDefault = "is_default"
    }
    
    var maskedAccountNumber: String {
        guard accountNumber.count >= 4 else { return accountNumber }
        let suffix = String(accountNumber.suffix(4))
        return "****\(suffix)"
    }
}

struct WithdrawalMethod: Codable, Identifiable {
    let id: String
    let name: String
    let minAmount: Decimal
    let maxAmount: Decimal
    let fee: Decimal
    let processingTime: String
    
    enum CodingKeys: String, CodingKey {
        case id
        case name
        case minAmount = "min_amount"
        case maxAmount = "max_amount"
        case fee
        case processingTime = "processing_time"
    }
}
//
//  Merchant.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct Merchant: Codable, Identifiable {
    let id: Int
    let merchantName: String
    let logoUrl: String?
    let description: String?
    let maxCashbackRate: Decimal?
    let category: Category?
    
    enum CodingKeys: String, CodingKey {
        case id = "merchant_id"
        case merchantName = "merchant_name"
        case logoUrl = "logo_url"
        case description
        case maxCashbackRate = "max_cashback_rate"
        case category
    }
}

struct Category: Codable, Identifiable {
    let id: Int
    let categoryName: String
    let slug: String
    let iconUrl: String?
    let merchantCount: Int?
    
    enum CodingKeys: String, CodingKey {
        case id = "category_id"
        case categoryName = "category_name"
        case slug
        case iconUrl = "icon_url"
        case merchantCount = "merchant_count"
    }
}

struct CashbackOffer: Codable, Identifiable {
    let id: Int
    let merchant: Merchant
    let title: String
    let cashbackRate: Decimal
    let cashbackType: String
    let maxCashback: Decimal?
    let startDate: Date
    let endDate: Date
    
    enum CodingKeys: String, CodingKey {
        case id = "offer_id"
        case merchant
        case title
        case cashbackRate = "cashback_rate"
        case cashbackType = "cashback_type"
        case maxCashback = "max_cashback"
        case startDate = "start_date"
        case endDate = "end_date"
    }
}
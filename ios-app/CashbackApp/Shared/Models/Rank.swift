//
//  Rank.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct Rank: Codable, Identifiable {
    let id: Int
    let name: String
    let minOrders: Int
    let cashbackBonus: Decimal
    
    enum CodingKeys: String, CodingKey {
        case id
        case name
        case minOrders = "min_orders"
        case cashbackBonus = "cashback_bonus"
    }
}

struct UserRankInfo: Codable {
    let currentRank: Rank
    let nextRank: Rank?
    let totalOrders: Int
    let ordersToNextRank: Int
    
    enum CodingKeys: String, CodingKey {
        case currentRank = "current_rank"
        case nextRank = "next_rank"
        case totalOrders = "total_orders"
        case ordersToNextRank = "orders_to_next_rank"
    }
}
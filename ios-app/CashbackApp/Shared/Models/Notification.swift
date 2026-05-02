//
//  Notification.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct AppNotification: Codable, Identifiable {
    let id: Int
    let title: String
    let message: String
    let type: NotificationType
    let isRead: Bool
    let linkUrl: String?
    let createdAt: Date
    
    enum CodingKeys: String, CodingKey {
        case id
        case title
        case message
        case type
        case isRead = "is_read"
        case linkUrl = "link_url"
        case createdAt = "created_at"
    }
}

enum NotificationType: String, Codable, CaseIterable {
    case cashback
    case withdrawal
    case system
    case promotion
    
    var icon: String {
        switch self {
        case .cashback: return "💰"
        case .withdrawal: return "💸"
        case .system: return "🔔"
        case .promotion: return "🎉"
        }
    }
}
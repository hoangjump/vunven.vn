//
//  ShortURL.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

struct ShortURL: Codable, Identifiable {
    let id: Int
    let shortCode: String
    let shortUrl: String
    let originalUrl: String
    let title: String?
    let clickCount: Int
    let createdAt: Date
    
    enum CodingKeys: String, CodingKey {
        case id = "url_id"
        case shortCode = "short_code"
        case shortUrl = "short_url"
        case originalUrl = "original_url"
        case title
        case clickCount = "click_count"
        case createdAt = "created_at"
    }
}

struct URLAnalytics: Codable {
    let totalClicks: Int
    let uniqueVisitors: Int
    let clicksByDay: [DayClick]
    let topReferrers: [Referrer]
    let devices: DeviceStats
    
    enum CodingKeys: String, CodingKey {
        case totalClicks = "total_clicks"
        case uniqueVisitors = "unique_visitors"
        case clicksByDay = "clicks_by_day"
        case topReferrers = "top_referrers"
        case devices
    }
}

struct DayClick: Codable, Identifiable {
    let date: String
    let clicks: Int
    
    var id: String { date }
}

struct Referrer: Codable, Identifiable {
    let referrer: String
    let count: Int
    
    var id: String { referrer }
}

struct DeviceStats: Codable {
    let mobile: Int
    let desktop: Int
    let tablet: Int
}
//
//  Config.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

enum Config {
    #if DEBUG
    static let apiBaseURL = "http://localhost:3000/api/v1"
    #else
    static let apiBaseURL = "https://api.hoantien.vn/api/v1"
    #endif
    
    static let appVersion = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
    static let bundleIdentifier = Bundle.main.bundleIdentifier ?? "com.cashback.app"
    
    // Network configuration
    static let requestTimeout: TimeInterval = 30.0
    static let maxRetryCount = 3
    
    // Pagination
    static let defaultPageSize = 20
    static let maxPageSize = 100
}
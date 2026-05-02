//
//  Constants.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation
import SwiftUI

enum Constants {
    // App
    static let appName = "Hoàn Tiền"
    static let minPasswordLength = 6
    static let maxPasswordLength = 100
    static let minWithdrawalAmount = 50000
    
    // UI
    static let cornerRadius: CGFloat = 12
    static let buttonHeight: CGFloat = 52
    static let iconSize: CGFloat = 24
    static let textFieldHeight: CGFloat = 56
    
    // Animation
    static let defaultAnimationDuration: Double = 0.3
    static let slowAnimationDuration: Double = 0.5
}

// MARK: - App Colors
enum AppColors {
    // Primary - Shopee-like orange/red gradient
    static let primary = Color(hex: "EE4D2D")
    static let primaryDark = Color(hex: "D73211")
    static let primaryLight = Color(hex: "FF6633")
    
    // Gradient
    static let primaryGradient = LinearGradient(
        colors: [Color(hex: "FF6B4A"), Color(hex: "EE4D2D")],
        startPoint: .leading,
        endPoint: .trailing
    )
    
    // Secondary
    static let secondary = Color(hex: "26AA99")
    
    // Background
    static let background = Color(hex: "F5F5F5")
    static let cardBackground = Color.white
    
    // Text
    static let textPrimary = Color(hex: "222222")
    static let textSecondary = Color(hex: "757575")
    static let textMuted = Color(hex: "B0B0B0")
    
    // Status
    static let success = Color(hex: "26AA99")
    static let warning = Color(hex: "FFB822")
    static let error = Color(hex: "F44336")
    static let pending = Color(hex: "FF9800")
    
    // Border
    static let border = Color(hex: "E8E8E8")
    static let borderFocused = Color(hex: "EE4D2D")
}

// MARK: - Color Extension for Hex
extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch hex.count {
        case 3: // RGB (12-bit)
            (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6: // RGB (24-bit)
            (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8: // ARGB (32-bit)
            (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default:
            (a, r, g, b) = (255, 0, 0, 0)
        }
        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue: Double(b) / 255,
            opacity: Double(a) / 255
        )
    }
}

enum Platform {
    case shopee
    case tiktok
    case lazada
    
    var name: String {
        switch self {
        case .shopee: return "Shopee"
        case .tiktok: return "TikTok Shop"
        case .lazada: return "Lazada"
        }
    }
    
    var domain: String {
        switch self {
        case .shopee: return "shopee.vn"
        case .tiktok: return "tiktok.com"
        case .lazada: return "lazada.vn"
        }
    }
    
    static func detect(from url: String) -> Platform? {
        if url.contains("shopee.vn") { return .shopee }
        if url.contains("tiktok.com") { return .tiktok }
        if url.contains("lazada.vn") { return .lazada }
        return nil
    }
}
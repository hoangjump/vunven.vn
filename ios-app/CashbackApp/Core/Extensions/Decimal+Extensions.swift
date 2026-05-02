//
//  Decimal+Extensions.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

extension Decimal {
    var formattedVND: String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .currency
        formatter.currencyCode = "VND"
        formatter.currencySymbol = "₫"
        formatter.maximumFractionDigits = 0
        formatter.locale = Locale(identifier: "vi_VN")
        return formatter.string(from: NSDecimalNumber(decimal: self)) ?? "0 ₫"
    }
    
    var formattedCompact: String {
        if self >= 1_000_000_000 {
            return String(format: "%.1f tỷ", (self as NSDecimalNumber).doubleValue / 1_000_000_000)
        } else if self >= 1_000_000 {
            return String(format: "%.1f triệu", (self as NSDecimalNumber).doubleValue / 1_000_000)
        } else if self >= 1_000 {
            return String(format: "%.1f nghìn", (self as NSDecimalNumber).doubleValue / 1_000)
        } else {
            return formattedVND
        }
    }
}

extension Double {
    var toDecimal: Decimal {
        Decimal(self)
    }
}

extension Int {
    var formattedVND: String {
        Decimal(self).formattedVND
    }
    
    var toDecimal: Decimal {
        Decimal(self)
    }
}
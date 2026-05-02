import Foundation

extension Double {
    /// Format as VND currency: 50000 → "50.000đ"
    var vnd: String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        formatter.maximumFractionDigits = 0
        let formatted = formatter.string(from: NSNumber(value: self)) ?? "\(Int(self))"
        return "\(formatted)đ"
    }

    /// Format as brand reward points: 5000 -> "5.000 hạt gạo"
    var riceGrains: String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        formatter.maximumFractionDigits = 0
        let formatted = formatter.string(from: NSNumber(value: self)) ?? "\(Int(self))"
        return "\(formatted) \(Config.pointUnit)"
    }

    /// Format as compact: 1500000 -> "1.5M", 50000 -> "50K"
    var compact: String {
        if self >= 1_000_000 {
            return String(format: "%.1fM", self / 1_000_000)
        } else if self >= 1_000 {
            return String(format: "%.0fK", self / 1_000)
        }
        return "\(Int(self))"
    }

    /// Convert VND to hạt gạo
    var toXu: Double { self / Config.coinRate }

    /// Convert hạt gạo to VND
    var toVND: Double { self * Config.coinRate }
}

extension Int {
    var vnd: String { Double(self).vnd }
    var riceGrains: String { Double(self).riceGrains }
}

//
//  Date+Extensions.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

extension Date {
    func formattedDate() -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "dd/MM/yyyy"
        formatter.locale = Locale(identifier: "vi_VN")
        return formatter.string(from: self)
    }
    
    func formattedDateTime() -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm dd/MM/yyyy"
        formatter.locale = Locale(identifier: "vi_VN")
        return formatter.string(from: self)
    }
    
    func timeAgo() -> String {
        let seconds = Int(abs(self.timeIntervalSinceNow))
        let minutes = seconds / 60
        let hours = minutes / 60
        let days = hours / 24
        
        if seconds < 60 {
            return "Vừa xong"
        } else if minutes < 60 {
            return "\(minutes) phút trước"
        } else if hours < 24 {
            return "\(hours) giờ trước"
        } else if days < 7 {
            return "\(days) ngày trước"
        } else if days < 30 {
            let weeks = days / 7
            return "\(weeks) tuần trước"
        } else if days < 365 {
            let months = days / 30
            return "\(months) tháng trước"
        } else {
            let years = days / 365
            return "\(years) năm trước"
        }
    }
    
    var startOfDay: Date {
        Calendar.current.startOfDay(for: self)
    }
    
    var endOfDay: Date {
        let calendar = Calendar.current
        var components = DateComponents()
        components.day = 1
        components.second = -1
        return calendar.date(byAdding: components, to: startOfDay) ?? self
    }
    
    func adding(days: Int) -> Date {
        Calendar.current.date(byAdding: .day, value: days, to: self) ?? self
    }
}
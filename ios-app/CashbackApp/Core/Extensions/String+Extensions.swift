//
//  String+Extensions.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

extension String {
    var isValidEmail: Bool {
        let emailRegex = "[A-Z0-9a-z._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,64}"
        let emailPredicate = NSPredicate(format: "SELF MATCHES %@", emailRegex)
        return emailPredicate.evaluate(with: self)
    }
    
    var isValidPhone: Bool {
        let phoneRegex = "^0[0-9]{9,10}$"
        let phonePredicate = NSPredicate(format: "SELF MATCHES %@", phoneRegex)
        return phonePredicate.evaluate(with: self)
    }
    
    var isNumeric: Bool {
        return Double(self) != nil
    }
    
    func maskedPhone() -> String {
        guard count >= 10 else { return self }
        let prefix = String(prefix(3))
        let suffix = String(suffix(3))
        return "\(prefix)***\(suffix)"
    }
    
    func maskedEmail() -> String {
        guard let atRange = range(of: "@") else { return self }
        let username = String(self[..<atRange.lowerBound])
        let domain = String(self[atRange.lowerBound...])
        
        if username.count > 2 {
            let maskedUsername = String(username.prefix(3)) + String(repeating: "*", count: username.count - 3)
            return maskedUsername + domain
        }
        return self
    }
    
    var trimmed: String {
        trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
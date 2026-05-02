//
//  Validators.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation

enum ValidationError: LocalizedError {
    case empty
    case invalidEmail
    case invalidPhone
    case passwordTooShort
    case passwordTooLong
    case passwordMismatch
    case invalidAmount
    case amountTooLow
    
    var errorDescription: String? {
        switch self {
        case .empty:
            return "Không được để trống"
        case .invalidEmail:
            return "Email không hợp lệ"
        case .invalidPhone:
            return "Số điện thoại không hợp lệ"
        case .passwordTooShort:
            return "Mật khẩu phải có ít nhất \(Constants.minPasswordLength) ký tự"
        case .passwordTooLong:
            return "Mật khẩu không được quá \(Constants.maxPasswordLength) ký tự"
        case .passwordMismatch:
            return "Mật khẩu không khớp"
        case .invalidAmount:
            return "Số tiền không hợp lệ"
        case .amountTooLow:
            return "Số tiền rút tối thiểu là \(Constants.minWithdrawalAmount.formattedVND)"
        }
    }
}

struct Validators {
    static func validateEmail(_ email: String) throws {
        guard !email.trimmed.isEmpty else {
            throw ValidationError.empty
        }
        guard email.isValidEmail else {
            throw ValidationError.invalidEmail
        }
    }
    
    static func validatePhone(_ phone: String?) throws {
        if let phone = phone, !phone.trimmed.isEmpty {
            guard phone.isValidPhone else {
                throw ValidationError.invalidPhone
            }
        }
    }
    
    static func validatePassword(_ password: String) throws {
        guard !password.trimmed.isEmpty else {
            throw ValidationError.empty
        }
        guard password.count >= Constants.minPasswordLength else {
            throw ValidationError.passwordTooShort
        }
        guard password.count <= Constants.maxPasswordLength else {
            throw ValidationError.passwordTooLong
        }
    }
    
    static func validatePasswordMatch(_ password: String, confirmPassword: String) throws {
        guard password == confirmPassword else {
            throw ValidationError.passwordMismatch
        }
    }
    
    static func validateWithdrawalAmount(_ amount: Decimal, availableBalance: Decimal) throws {
        guard amount > 0 else {
            throw ValidationError.invalidAmount
        }
        guard amount >= Constants.minWithdrawalAmount.toDecimal else {
            throw ValidationError.amountTooLow
        }
        guard amount <= availableBalance else {
            throw ValidationError.invalidAmount
        }
    }
    
    static func validateRequired(_ value: String, fieldName: String = "Giá trị") throws {
        guard !value.trimmed.isEmpty else {
            throw ValidationError.empty
        }
    }
}
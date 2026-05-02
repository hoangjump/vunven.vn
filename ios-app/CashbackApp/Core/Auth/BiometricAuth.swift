//
//  BiometricAuth.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import Foundation
import LocalAuthentication

enum BiometricType {
    case none
    case touchID
    case faceID
}

class BiometricAuth {
    static let shared = BiometricAuth()
    
    private let context = LAContext()
    
    private init() {}
    
    var biometricType: BiometricType {
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
            return .none
        }
        
        switch context.biometryType {
        case .none:
            return .none
        case .touchID:
            return .touchID
        case .faceID:
            return .faceID
        case .opticID:
            return .faceID  // Treat opticID as faceID for now
        @unknown default:
            return .none
        }
    }
    
    var isAvailable: Bool {
        biometricType != .none
    }
    
    var biometricName: String {
        switch biometricType {
        case .touchID:
            return "Touch ID"
        case .faceID:
            return "Face ID"
        case .none:
            return "Biometric"
        }
    }
    
    func authenticate(reason: String, completion: @escaping (Result<Void, Error>) -> Void) {
        var error: NSError?
        
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
            completion(.failure(error ?? BiometricError.notAvailable))
            return
        }
        
        context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { success, error in
            DispatchQueue.main.async {
                if success {
                    completion(.success(()))
                } else {
                    completion(.failure(error ?? BiometricError.failed))
                }
            }
        }
    }
}

enum BiometricError: LocalizedError {
    case notAvailable
    case notEnrolled
    case failed
    case userCancel
    case userFallback
    case systemCancel
    case passcodeNotSet
    case unknown
    
    var errorDescription: String? {
        switch self {
        case .notAvailable:
            return "Thiết bị không hỗ trợ xác thực sinh trắc học"
        case .notEnrolled:
            return "Chưa thiết lập \(BiometricAuth.shared.biometricName)"
        case .failed:
            return "Xác thực không thành công"
        case .userCancel:
            return "Bạn đã hủy xác thực"
        case .userFallback:
            return "Bạn đã chọn nhập mật khẩu"
        case .systemCancel:
            return "Hệ thống đã hủy xác thực"
        case .passcodeNotSet:
            return "Chưa thiết lập mã khóa thiết bị"
        case .unknown:
            return "Đã có lỗi xảy ra"
        }
    }
}
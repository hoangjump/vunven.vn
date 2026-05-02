import Foundation

struct AuthService {
    func login(email: String, password: String) async throws -> AuthResponse {
        try await APIClient.shared.request(.login(email: email, password: password))
    }

    func reactivateAccount(email: String, password: String) async throws -> AuthResponse {
        try await APIClient.shared.request(.reactivateAccount(email: email, password: password))
    }

    func register(email: String, password: String, fullName: String, referralCode: String?) async throws -> AuthResponse {
        try await APIClient.shared.request(.register(email: email, password: password, fullName: fullName, referralCode: referralCode))
    }

    func googleLogin(idToken: String, referralCode: String?) async throws -> AuthResponse {
        try await APIClient.shared.request(.googleLogin(idToken: idToken, referralCode: referralCode))
    }

    func appleLogin(identityToken: String, fullName: String?, email: String?, referralCode: String?) async throws -> AuthResponse {
        try await APIClient.shared.request(.appleLogin(
            identityToken: identityToken,
            fullName: fullName,
            email: email,
            referralCode: referralCode
        ))
    }

    func refresh(_ refreshToken: String) async throws -> AuthResponse {
        try await APIClient.shared.request(.refreshToken(refreshToken))
    }

    func logout() async throws {
        try await APIClient.shared.requestVoid(.logout)
    }
}

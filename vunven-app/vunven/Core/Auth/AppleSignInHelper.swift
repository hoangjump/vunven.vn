import AuthenticationServices
import Foundation
import SwiftUI

struct AppleSignInResult {
    let identityToken: String
    let fullName: String?
    let email: String?
}

@MainActor
final class AppleSignInHelper: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {

    private static let cachedEmailPrefix = "appleSignIn.email."

    private var continuation: CheckedContinuation<AppleSignInResult, Error>?

    func signIn() async throws -> AppleSignInResult {
        guard continuation == nil else {
            throw APIError.clientError("Đang xử lý đăng nhập Apple")
        }

        return try await withCheckedThrowingContinuation { continuation in
            self.continuation = continuation

            let provider = ASAuthorizationAppleIDProvider()
            let request = provider.createRequest()
            request.requestedScopes = [.fullName, .email]

            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    // MARK: - ASAuthorizationControllerDelegate

    nonisolated func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let identityToken = String(data: tokenData, encoding: .utf8) else {
            Task { @MainActor in
                continuation?.resume(throwing: APIError.clientError("Không thể xác thực Apple ID"))
                continuation = nil
            }
            return
        }

        let fullName: String? = {
            let name = credential.fullName
            let parts = [name?.givenName, name?.familyName].compactMap { $0 }
            return parts.isEmpty ? nil : parts.joined(separator: " ")
        }()

        let email = credential.email

        Task { @MainActor in
            let resolvedEmail = email
                ?? Self.email(fromIdentityToken: identityToken)
                ?? Self.cachedEmail(for: credential.user)
            if let resolvedEmail {
                Self.cacheEmail(resolvedEmail, for: credential.user)
            }
            continuation?.resume(returning: AppleSignInResult(
                identityToken: identityToken,
                fullName: fullName,
                email: resolvedEmail
            ))
            continuation = nil
        }
    }

    nonisolated func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        Task { @MainActor in
            if (error as? ASAuthorizationError)?.code == .canceled {
                continuation?.resume(throwing: APIError.clientError("Đã hủy đăng nhập"))
            } else {
                continuation?.resume(throwing: APIError.clientError(error.localizedDescription))
            }
            continuation = nil
        }
    }

    // MARK: - Presentation Context

    nonisolated func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        MainActor.assumeIsolated {
            let windows = UIApplication.shared.connectedScenes
                .compactMap { $0 as? UIWindowScene }
                .flatMap(\.windows)
            return windows.first(where: \.isKeyWindow) ?? windows.first ?? UIWindow()
        }
    }

    private static func cacheEmail(_ email: String, for userIdentifier: String) {
        UserDefaults.standard.set(email, forKey: cachedEmailPrefix + userIdentifier)
    }

    private static func cachedEmail(for userIdentifier: String) -> String? {
        UserDefaults.standard.string(forKey: cachedEmailPrefix + userIdentifier)
    }

    private static func email(fromIdentityToken token: String) -> String? {
        let parts = token.split(separator: ".")
        guard parts.count >= 2 else { return nil }

        var payload = String(parts[1])
            .replacingOccurrences(of: "-", with: "+")
            .replacingOccurrences(of: "_", with: "/")

        let padding = payload.count % 4
        if padding > 0 {
            payload.append(String(repeating: "=", count: 4 - padding))
        }

        guard
            let data = Data(base64Encoded: payload),
            let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else {
            return nil
        }

        return json["email"] as? String
    }
}

import Foundation
import GoogleSignIn

@MainActor
final class GoogleSignInHelper {
    static let shared = GoogleSignInHelper()

    /// Web Client ID — backend GOOGLE_CLIENT_ID verifies audience against this
    private let serverClientID = "255030238490-u37cctv242sft5dpva3udf0e1ak4vdld.apps.googleusercontent.com"

    private init() {
        // Configure GIDSignIn with server (web) client ID
        // This ensures idToken.audience matches backend's expected client ID
        GIDSignIn.sharedInstance.configuration = GIDConfiguration(
            clientID: Config.googleClientID,
            serverClientID: serverClientID
        )
    }

    func signIn() async throws -> String {
        guard let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
              let rootVC = windowScene.keyWindow?.rootViewController else {
            throw APIError.clientError("Không tìm thấy window")
        }

        let result = try await GIDSignIn.sharedInstance.signIn(withPresenting: rootVC)

        guard let idToken = result.user.idToken?.tokenString else {
            throw APIError.clientError("Không lấy được Google ID token")
        }

        return idToken
    }
}

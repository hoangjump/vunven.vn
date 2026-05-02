import Foundation
import SwiftUI

@Observable
@MainActor
final class AuthManager {
    var user: User?
    var isAuthenticated = false
    var isLoading = true
    var error: String?
    var isPostLoginSyncing = false
    var postLoginSyncMessage = "Đang cập nhật dữ liệu tài khoản..."
    var appReloadToken = UUID()

    private let keychain = KeychainService.shared
    private var postLoginSyncTask: Task<Void, Never>?

    init() {
        checkAuthStatus()
    }

    // MARK: - Auth State

    private func checkAuthStatus() {
        if keychain.hasTokens {
            SharedSessionStore.syncFromKeychain()
            isAuthenticated = true
            Task { await refreshUserProfile() }
        }
        isLoading = false
    }

    // MARK: - Login

    func login(email: String, password: String) async throws {
        error = nil
        let response: AuthResponse = try await APIClient.shared.request(
            .login(email: email, password: password)
        )
        await saveAuth(response)
    }

    func reactivateAccount(email: String, password: String) async throws {
        error = nil
        let response: AuthResponse = try await APIClient.shared.request(
            .reactivateAccount(email: email, password: password)
        )
        await saveAuth(response)
    }

    func loginWithGoogle(idToken: String) async throws {
        error = nil
        let response: AuthResponse = try await APIClient.shared.request(
            .googleLogin(idToken: idToken)
        )
        await saveAuth(response)
    }

    func register(email: String, password: String, fullName: String, referralCode: String? = nil) async throws {
        error = nil
        let response: AuthResponse = try await APIClient.shared.request(
            .register(email: email, password: password, fullName: fullName, referralCode: referralCode)
        )
        await saveAuth(response)
    }

    func loginWithApple(identityToken: String, fullName: String?, email: String?) async throws {
        error = nil
        let response: AuthResponse = try await APIClient.shared.request(
            .appleLogin(identityToken: identityToken, fullName: fullName, email: email)
        )
        await saveAuth(response)
    }

    // MARK: - Logout

    func logout() async {
        postLoginSyncTask?.cancel()
        isPostLoginSyncing = false
        try? await APIClient.shared.requestVoid(.logout)
        await clearLocalSession()
    }

    func deleteAccount() async throws {
        postLoginSyncTask?.cancel()
        isPostLoginSyncing = false
        try await APIClient.shared.requestVoid(.deleteCurrentUser)
        await clearLocalSession()
    }

    private func clearLocalSession() async {
        keychain.clearTokens()
        SharedSessionStore.clear()
        await CacheManager.shared.clearAll()
        await CacheManager.shared.setActiveUserID(nil)
        user = nil
        isAuthenticated = false
    }

    // MARK: - Refresh Profile

    func refreshUserProfile() async {
        do {
            let profile: User = try await APIClient.shared.request(.me)
            user = profile
            await CacheManager.shared.setActiveUserID(profile.userId)
        } catch let apiError as APIError {
            if case .unauthorized = apiError {
                // Token expired and refresh failed
                keychain.clearTokens()
                SharedSessionStore.clear()
                postLoginSyncTask?.cancel()
                isPostLoginSyncing = false
                await CacheManager.shared.clearAll()
                await CacheManager.shared.setActiveUserID(nil)
                isAuthenticated = false
                user = nil
            }
        } catch {
            // Network error — keep current state
        }
    }

    // MARK: - Private

    private func saveAuth(_ response: AuthResponse) async {
        let previousUserId = await CacheManager.shared.activeUserID()
        if let previousUserId, previousUserId != response.user.userId {
            await CacheManager.shared.clearAll()
        }

        await CacheManager.shared.setActiveUserID(response.user.userId)
        keychain.accessToken = response.accessToken
        keychain.refreshToken = response.refreshToken
        SharedSessionStore.save(
            accessToken: response.accessToken,
            refreshToken: response.refreshToken
        )
        user = response.user
        isAuthenticated = true
        PushNotificationRegistrar.shared.requestAuthorizationAndRegisterIfAvailable()
        try? await DeviceService.shared.registerCurrentDeviceIfPossible()
        startPostLoginSync()
    }

    private func startPostLoginSync() {
        postLoginSyncTask?.cancel()
        isPostLoginSyncing = true
        postLoginSyncMessage = "Đang cập nhật số dư và dữ liệu tài khoản..."

        postLoginSyncTask = Task { @MainActor [weak self] in
            guard let self else { return }

            await self.refreshUserProfile()

            if Task.isCancelled { return }

            // Remount root views so screen-level .task hooks reload authenticated data.
            self.appReloadToken = UUID()

            if Task.isCancelled { return }

            try? await Task.sleep(for: .milliseconds(1800))

            if Task.isCancelled { return }
            self.isPostLoginSyncing = false
        }
    }
}

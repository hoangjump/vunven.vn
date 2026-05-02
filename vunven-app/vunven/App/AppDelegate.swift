import UIKit
import UserNotifications

/// AppDelegate for Push Notifications (APNs)
/// Requires Apple Developer Account to enable Push Notifications capability
class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    @MainActor
    static var pendingShareURLFromLaunch: String?
    @MainActor
    static var pendingPushDeepLinkFromLaunch: PendingPushDeepLink?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        PushNotificationRegistrar.shared.requestAuthorizationAndRegisterIfAvailable()

        if let userInfo = launchOptions?[.remoteNotification] as? [AnyHashable: Any] {
            dispatchPushDeepLinkIfNeeded(from: userInfo)
        }

        return true
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        consumePendingSharedURLIfNeeded()
    }

    func application(
        _ app: UIApplication,
        open url: URL,
        options: [UIApplication.OpenURLOptionsKey: Any] = [:]
    ) -> Bool {
        guard url.scheme?.lowercased() == Config.urlScheme else {
            return false
        }

        consumePendingSharedURLIfNeeded()
        return true
    }

    private func consumePendingSharedURLIfNeeded() {
        guard let urlString = ShareHandoffStore.consumePendingURL() else {
            return
        }

        dispatchPendingShareURL(urlString)
    }

    @MainActor
    private func dispatchPendingShareURL(_ urlString: String) {
        Self.pendingShareURLFromLaunch = urlString

        NotificationCenter.default.post(
            name: .pendingShareURLReceived,
            object: nil,
            userInfo: ["url": urlString]
        )
    }

    // MARK: - Device Token

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        let token = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
        #if DEBUG
        print("[Push] Device token: \(token)")
        #endif

        Task {
            DeviceService.shared.savePushToken(token)
            try? await DeviceService.shared.registerCurrentDeviceIfPossible()
        }
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        #if DEBUG
        print("[Push] Failed to register: \(error)")
        #endif
    }

    // MARK: - Handle Notification (foreground)

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        // Show banner even when app is in foreground
        completionHandler([.banner, .badge, .sound])
    }

    // MARK: - Handle Notification Tap

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        let userInfo = response.notification.request.content.userInfo

        if userInfo["source"] as? String == "share_extension" {
            if let pendingURL = userInfo["pendingURL"] as? String, !pendingURL.isEmpty {
                ShareHandoffStore.clearPendingShortLink()
                Task { @MainActor in
                    self.dispatchPendingShareURL(pendingURL)
                }
            } else {
                consumePendingSharedURLIfNeeded()
            }
        }

        // Handle deep link from push notification. Backend may send either a direct deepLink
        // or typed metadata for older payload variants.
        dispatchPushDeepLinkIfNeeded(from: userInfo)

        completionHandler()
    }

    private func dispatchPushDeepLinkIfNeeded(from userInfo: [AnyHashable: Any]) {
        guard let deepLink = pushDeepLink(from: userInfo) else {
            return
        }

        let imageUrl = userInfo["imageUrl"] as? String
        Task { @MainActor in
            self.dispatchPushDeepLink(urlString: deepLink, imageUrl: imageUrl)
        }
    }

    @MainActor
    private func dispatchPushDeepLink(urlString: String, imageUrl: String?) {
        let payload = PendingPushDeepLink(
            urlString: urlString,
            imageUrl: imageUrl?.isEmpty == false ? imageUrl : nil
        )
        Self.pendingPushDeepLinkFromLaunch = payload

        NotificationCenter.default.post(
            name: .handleDeepLink,
            object: nil,
            userInfo: payload.notificationUserInfo
        )
    }

    private func pushDeepLink(from userInfo: [AnyHashable: Any]) -> String? {
        if let deepLink = userInfo["deepLink"] as? String, !deepLink.isEmpty {
            return deepLink
        }

        if userInfo["type"] as? String == "community_post",
           let postId = userInfo["postId"] {
            return "\(Config.urlScheme)://community/posts/\(postId)"
        }

        if userInfo["type"] as? String == "announcement",
           let announcementId = userInfo["announcementId"] {
            return "\(Config.urlScheme)://announcements/\(announcementId)"
        }

        if let webUrl = userInfo["webUrl"] as? String, !webUrl.isEmpty {
            return webUrl
        }

        return nil
    }
}

extension Notification.Name {
    static let handleDeepLink = Notification.Name("handleDeepLink")
    static let pendingShareURLReceived = Notification.Name("pendingShareURLReceived")
}

struct PendingPushDeepLink: Sendable {
    let urlString: String
    let imageUrl: String?

    var notificationUserInfo: [String: Any] {
        var userInfo: [String: Any] = ["url": urlString]
        if let imageUrl {
            userInfo["imageUrl"] = imageUrl
        }
        return userInfo
    }
}

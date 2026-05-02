import UIKit
import UserNotifications

@MainActor
final class PushNotificationRegistrar {
    static let shared = PushNotificationRegistrar()

    private init() {}

    func requestAuthorizationAndRegisterIfAvailable() {
        guard isPushNotificationsEnabled else {
            #if DEBUG
            print("[Push] Skip APNs registration: disabled in Info.plist")
            #endif
            return
        }

        UNUserNotificationCenter.current().getNotificationSettings { settings in
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral:
                DispatchQueue.main.async {
                    UIApplication.shared.registerForRemoteNotifications()
                }

            case .notDetermined:
                UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
                    if let error {
                        #if DEBUG
                        print("[Push] Auth error: \(error)")
                        #endif
                        return
                    }

                    guard granted else {
                        #if DEBUG
                        print("[Push] Permission denied")
                        #endif
                        return
                    }

                    DispatchQueue.main.async {
                        UIApplication.shared.registerForRemoteNotifications()
                    }
                }

            case .denied:
                #if DEBUG
                print("[Push] Permission denied")
                #endif

            @unknown default:
                break
            }
        }
    }

    private var isPushNotificationsEnabled: Bool {
        Bundle.main.object(forInfoDictionaryKey: "PushNotificationsEnabled") as? Bool ?? false
    }
}

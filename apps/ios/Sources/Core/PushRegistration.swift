import Foundation
import UIKit
import Combine
import UserNotifications

/// Registers for remote notifications and posts the device token to `POST /api/me/fcm-token`.
/// Full FCM delivery on iOS still requires Firebase (`GoogleService-Info.plist`) + APNs key in Firebase Console.
@MainActor
final class PushRegistration: ObservableObject {
    static let shared = PushRegistration()

    private let api = APIClient()
    private let defaultsKey = "cq365_last_push_token"

    private init() {}

    func requestPermissionAndRegister() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, _ in
            guard granted else { return }
            DispatchQueue.main.async {
                UIApplication.shared.registerForRemoteNotifications()
            }
        }
    }

    func storeDeviceToken(_ data: Data) {
        let token = data.map { String(format: "%02.2hhx", $0) }.joined()
        UserDefaults.standard.set(token, forKey: defaultsKey)
        Task { await syncWithBackendIfPossible() }
    }

    func syncWithBackendIfPossible() async {
        guard let auth = KeychainStore.readToken(),
              let push = UserDefaults.standard.string(forKey: defaultsKey),
              push.count >= 10
        else { return }
        do {
            try await api.registerFcmToken(token: auth, fcmToken: push)
        } catch {
            // Non-fatal
        }
    }

    func unregisterFromBackend() async {
        guard let auth = KeychainStore.readToken() else { return }
        do {
            try await api.unregisterFcmToken(token: auth)
        } catch {
            // ignore
        }
        UserDefaults.standard.removeObject(forKey: defaultsKey)
    }
}

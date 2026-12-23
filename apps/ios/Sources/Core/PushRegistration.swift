import Foundation
import UserNotifications

/// Registers for remote notifications and posts the device token to `POST /api/me/fcm-token`.
/// Full FCM delivery on iOS still requires Firebase (`GoogleService-Info.plist`) + APNs key in Firebase Console.
/// Until then, the API acknowledges the token (see `apps/api/src/routes/fcm.ts`).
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
                // UIApplication.shared.registerForRemoteNotifications() requires UIKit app lifecycle;
                // call from CyberQuest365App via NotificationCenter or AppDelegate bridge when Firebase is wired.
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
            // Non-fatal: backend may be unreachable offline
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

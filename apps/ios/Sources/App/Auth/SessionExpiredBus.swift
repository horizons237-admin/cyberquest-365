import Foundation
import Combine

@MainActor
final class SessionExpiredBus: ObservableObject {
    static let shared = SessionExpiredBus()

    @Published private(set) var expirationEvent: SessionExpirationEvent?
    private var isHandlingExpiration = false

    struct SessionExpirationEvent: Equatable {
        let id = UUID()
        let reason: String
        let occurredAt = Date()
    }

    func notifyExpired(reason: String = "unauthorized_401") {
        guard !isHandlingExpiration else { return }
        isHandlingExpiration = true

        KeychainStore.clearToken()
        expirationEvent = SessionExpirationEvent(reason: reason)
    }

    func resetForNewLogin() {
        isHandlingExpiration = false
        expirationEvent = nil
    }
}

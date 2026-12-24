import Foundation
import Combine

enum APIError: LocalizedError {
    case invalidURL
    case unauthorized
    case httpError(Int)
    case message(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL: return "URL API invalide"
        case .unauthorized: return "Session expirée"
        case .httpError(let code): return "Erreur HTTP \(code)"
        case .message(let m): return m
        }
    }
}

struct APIClient {
    let baseURL: URL

    init() {
        let configured = Bundle.main.object(forInfoDictionaryKey: "CQ365ApiBaseURL") as? String
        let raw = (configured ?? "https://cyberquest365.horizons237.info").trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        self.baseURL = URL(string: raw)!
    }

    func login(email: String, password: String) async throws -> String {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/auth/login"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(LoginRequest(email: email, password: password))
        let (data, resp) = try await URLSession.shared.data(for: req)
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
        let decoded = try JSONDecoder().decode(LoginResponse.self, from: data)
        guard let token = decoded.resolvedToken, !token.isEmpty else { throw APIError.unauthorized }
        return token
    }

    func register(email: String, username: String, password: String) async throws -> String {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/auth/register"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(RegisterRequest(email: email, pseudo: username, password: password))
        let (data, resp) = try await URLSession.shared.data(for: req)
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
        let decoded = try JSONDecoder().decode(LoginResponse.self, from: data)
        guard let token = decoded.resolvedToken, !token.isEmpty else { throw APIError.unauthorized }
        return token
    }

    @discardableResult
    func refreshAccessToken() async throws -> String {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/auth/refresh"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        req.httpBody = Data()
        let (data, resp) = try await URLSession.shared.data(for: req)
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
        let decoded = try JSONDecoder().decode(LoginResponse.self, from: data)
        guard let token = decoded.resolvedToken, !token.isEmpty else { throw APIError.unauthorized }
        return token
    }

    private func authorizedRequest(
        path: String,
        method: String = "GET",
        token: String,
        query: [URLQueryItem] = [],
        body: Data? = nil
    ) throws -> URLRequest {
        var components = URLComponents(url: baseURL.appendingPathComponent(path), resolvingAgainstBaseURL: false)!
        if !query.isEmpty { components.queryItems = query }
        guard let url = components.url else { throw APIError.invalidURL }
        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        if let body {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = body
        }
        return req
    }

    private func performAuthorized<T: Decodable>(
        path: String,
        method: String = "GET",
        token: String,
        query: [URLQueryItem] = [],
        body: Data? = nil,
        as type: T.Type
    ) async throws -> T {
        let req = try authorizedRequest(path: path, method: method, token: token, query: query, body: body)
        let (data, resp) = try await URLSession.shared.data(for: req)
        if let http = resp as? HTTPURLResponse, http.statusCode == 401 {
            let newToken = try await refreshAccessToken()
            try KeychainStore.saveToken(newToken)
            let retry = try authorizedRequest(path: path, method: method, token: newToken, query: query, body: body)
            let (data2, resp2) = try await URLSession.shared.data(for: retry)
            try SessionHTTPGuard.validate(resp2, requestPath: retry.url?.path ?? "")
            return try JSONDecoder().decode(T.self, from: data2)
        }
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
        return try JSONDecoder().decode(T.self, from: data)
    }

    func fetchMe(token: String) async throws -> UserProfile {
        let decoded: AuthMeResponse = try await performAuthorized(path: "api/me", token: token, as: AuthMeResponse.self)
        if let user = decoded.user { return user }
        return try await performAuthorized(path: "api/me", token: token, as: UserProfile.self)
    }

    func patchMe(token: String, certificateName: String?, emailReminders: Bool?) async throws -> UserProfile {
        let body = try JSONEncoder().encode(PatchMePayload(certificateName: certificateName, emailReminders: emailReminders))
        if let decoded = try? await performAuthorized(
            path: "api/me", method: "PATCH", token: token, body: body, as: AuthMeResponse.self
        ), let user = decoded.user {
            return user
        }
        return try await performAuthorized(
            path: "api/me", method: "PATCH", token: token, body: body, as: UserProfile.self
        )
    }

    func todayLab(token: String, lang: String = "fr") async throws -> TodayResponse {
        try await performAuthorized(
            path: "api/labs/today", token: token,
            query: [URLQueryItem(name: "lang", value: lang)],
            as: TodayResponse.self
        )
    }

    func getLab(token: String, id: String, lang: String = "fr") async throws -> Lab {
        let decoded: LabDetailResponse = try await performAuthorized(
            path: "api/labs/\(id)", token: token,
            query: [URLQueryItem(name: "lang", value: lang)],
            as: LabDetailResponse.self
        )
        return decoded.lab
    }

    func listLabs(token: String, month: Int? = nil, lang: String = "fr") async throws -> [LabSummary] {
        var query = [URLQueryItem(name: "lang", value: lang)]
        if let month { query.append(URLQueryItem(name: "month", value: String(month))) }
        let decoded: LabListResponse = try await performAuthorized(
            path: "api/labs", token: token, query: query, as: LabListResponse.self
        )
        return decoded.labs ?? []
    }

    func submitFlag(token: String, labId: String, flag: String) async throws -> SubmitFlagResponse {
        let body = try JSONEncoder().encode(SubmitFlagRequest(flag: flag))
        return try await performAuthorized(
            path: "api/labs/\(labId)/submit", method: "POST", token: token, body: body,
            as: SubmitFlagResponse.self
        )
    }

    func getHints(token: String, labId: String, lang: String = "fr") async throws -> HintResponse {
        try await performAuthorized(
            path: "api/labs/\(labId)/hints", method: "POST", token: token,
            query: [URLQueryItem(name: "lang", value: lang)],
            as: HintResponse.self
        )
    }

    func leaderboard(token: String, period: String = "all") async throws -> [LeaderboardEntry] {
        let decoded: LeaderboardResponse = try await performAuthorized(
            path: "api/leaderboard", token: token,
            query: [URLQueryItem(name: "period", value: period)],
            as: LeaderboardResponse.self
        )
        return decoded.resolved
    }

    func getFriends(token: String) async throws -> FriendsResponse {
        try await performAuthorized(path: "api/friends", token: token, as: FriendsResponse.self)
    }

    func inviteFriend(token: String, pseudo: String) async throws {
        let body = try JSONEncoder().encode(InviteFriendRequest(pseudo: pseudo))
        let req = try authorizedRequest(path: "api/friends", method: "POST", token: token, body: body)
        let (_, resp) = try await URLSession.shared.data(for: req)
        if let http = resp as? HTTPURLResponse, http.statusCode == 401 {
            let newToken = try await refreshAccessToken()
            try KeychainStore.saveToken(newToken)
            let retry = try authorizedRequest(path: "api/friends", method: "POST", token: newToken, body: body)
            let (_, resp2) = try await URLSession.shared.data(for: retry)
            try SessionHTTPGuard.validate(resp2, requestPath: retry.url?.path ?? "")
            return
        }
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
    }

    func acceptFriend(token: String, friendshipId: String) async throws {
        let path = "api/friends/\(friendshipId)/accept"
        let req = try authorizedRequest(path: path, method: "POST", token: token)
        let (_, resp) = try await URLSession.shared.data(for: req)
        if let http = resp as? HTTPURLResponse, http.statusCode == 401 {
            let newToken = try await refreshAccessToken()
            try KeychainStore.saveToken(newToken)
            let retry = try authorizedRequest(path: path, method: "POST", token: newToken)
            let (_, resp2) = try await URLSession.shared.data(for: retry)
            try SessionHTTPGuard.validate(resp2, requestPath: retry.url?.path ?? "")
            return
        }
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
    }

    func registerFcmToken(token: String, fcmToken: String) async throws {
        let body = try JSONEncoder().encode(FcmTokenRequest(token: fcmToken, platform: "ios"))
        let req = try authorizedRequest(path: "api/me/fcm-token", method: "POST", token: token, body: body)
        let (_, resp) = try await URLSession.shared.data(for: req)
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
    }

    func unregisterFcmToken(token: String) async throws {
        let req = try authorizedRequest(path: "api/me/fcm-token", method: "DELETE", token: token)
        let (_, resp) = try await URLSession.shared.data(for: req)
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
    }

    func issueCertificate(token: String) async throws -> CertificateInfo {
        let decoded: CertificateResponse = try await performAuthorized(
            path: "api/me/certificate",
            method: "POST",
            token: token,
            as: CertificateResponse.self
        )
        guard let cert = decoded.certificate else {
            throw APIError.message("Certificat indisponible")
        }
        return cert
    }

    func deleteAccount(token: String, confirmPseudo: String) async throws {
        let body = try JSONEncoder().encode(DeleteAccountRequest(confirmPseudo: confirmPseudo))
        let path = "api/me"
        let req = try authorizedRequest(path: path, method: "DELETE", token: token, body: body)
        let (_, resp) = try await URLSession.shared.data(for: req)
        if let http = resp as? HTTPURLResponse, http.statusCode == 401 {
            let newToken = try await refreshAccessToken()
            try KeychainStore.saveToken(newToken)
            let retry = try authorizedRequest(path: path, method: "DELETE", token: newToken, body: body)
            let (_, resp2) = try await URLSession.shared.data(for: retry)
            try SessionHTTPGuard.validate(resp2, requestPath: retry.url?.path ?? "")
            return
        }
        try SessionHTTPGuard.validate(resp, requestPath: req.url?.path ?? "")
    }
}

@MainActor
final class SessionStore: ObservableObject {
    @Published var isAuthenticated: Bool = KeychainStore.readToken() != nil
    @Published var profile: UserProfile?
    @Published var isSaving: Bool = false
    @Published var errorMessage: String?

    private let api = APIClient()

    func register(email: String, username: String, password: String) async {
        errorMessage = nil
        do {
            let token = try await api.register(email: email, username: username, password: password)
            try KeychainStore.saveToken(token)
            isAuthenticated = true
            await hydrateProfile()
            await PushRegistration.shared.syncWithBackendIfPossible()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func login(email: String, password: String) async {
        errorMessage = nil
        do {
            let token = try await api.login(email: email, password: password)
            try KeychainStore.saveToken(token)
            isAuthenticated = true
            await hydrateProfile()
            await PushRegistration.shared.syncWithBackendIfPossible()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func hydrateProfile() async {
        guard let token = KeychainStore.readToken() else {
            isAuthenticated = false
            return
        }
        do {
            profile = try await api.fetchMe(token: token)
        } catch APIError.unauthorized {
            logout()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func savePreferences(certificateName: String, emailReminders: Bool) async {
        guard let token = KeychainStore.readToken() else {
            logout()
            return
        }
        let previous = profile
        profile = UserProfile(
            id: previous?.id,
            email: previous?.email,
            certificateName: certificateName,
            emailReminders: emailReminders,
            username: previous?.username,
            xp: previous?.xp
        )
        isSaving = true
        errorMessage = nil
        defer { isSaving = false }
        do {
            profile = try await api.patchMe(
                token: token,
                certificateName: certificateName,
                emailReminders: emailReminders
            )
        } catch {
            profile = previous
            errorMessage = error.localizedDescription
        }
    }

    /// OAuth deep link `cyberquest://auth?token=…`
    func applyExternalToken(_ token: String) async {
        guard !token.isEmpty else { return }
        errorMessage = nil
        do {
            try KeychainStore.saveToken(token)
            isAuthenticated = true
            await hydrateProfile()
            await PushRegistration.shared.syncWithBackendIfPossible()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func logout() {
        Task { await PushRegistration.shared.unregisterFromBackend() }
        KeychainStore.clearToken()
        profile = nil
        isAuthenticated = false
    }

    func issueCertificate() async -> CertificateInfo? {
        guard let token = KeychainStore.readToken() else {
            logout()
            return nil
        }
        errorMessage = nil
        do {
            return try await api.issueCertificate(token: token)
        } catch {
            errorMessage = error.localizedDescription
            return nil
        }
    }

    func deleteAccount(confirmPseudo: String) async -> Bool {
        guard let token = KeychainStore.readToken() else {
            logout()
            return false
        }
        errorMessage = nil
        do {
            try await api.deleteAccount(token: token, confirmPseudo: confirmPseudo)
            logout()
            return true
        } catch {
            errorMessage = error.localizedDescription
            return false
        }
    }
}

import Foundation

enum APIError: LocalizedError {
    case invalidURL
    case unauthorized
    case httpError(Int)

    var errorDescription: String? {
        switch self {
        case .invalidURL: return "URL API invalide"
        case .unauthorized: return "Session expirée"
        case .httpError(let code): return "Erreur HTTP \(code)"
        }
    }
}

struct APIClient {
    let baseURL: URL

    init() {
        let configured = Bundle.main.object(forInfoDictionaryKey: "CQ365ApiBaseURL") as? String
        self.baseURL = URL(string: configured ?? "https://cyberquest365.horizons237.info")!
    }

    func login(email: String, password: String) async throws -> String {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/auth/login"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(LoginRequest(email: email, password: password))

        let (data, resp) = try await URLSession.shared.data(for: req)
        try validate(resp)
        let decoded = try JSONDecoder().decode(LoginResponse.self, from: data)
        guard let token = decoded.resolvedToken, !token.isEmpty else {
            throw APIError.unauthorized
        }
        return token
    }

    func fetchMe(token: String) async throws -> UserProfile {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/auth/me"))
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        let (data, resp) = try await URLSession.shared.data(for: req)
        try validate(resp)
        let decoded = try JSONDecoder().decode(AuthMeResponse.self, from: data)
        if let user = decoded.user {
            return user
        }
        return try JSONDecoder().decode(UserProfile.self, from: data)
    }

    func patchMe(token: String, certificateName: String?, emailReminders: Bool?) async throws -> UserProfile {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/me"))
        req.httpMethod = "PATCH"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        req.httpBody = try JSONEncoder().encode(
            PatchMePayload(certificateName: certificateName, emailReminders: emailReminders)
        )

        let (data, resp) = try await URLSession.shared.data(for: req)
        try validate(resp)
        if let decoded = try? JSONDecoder().decode(AuthMeResponse.self, from: data), let user = decoded.user {
            return user
        }
        return try JSONDecoder().decode(UserProfile.self, from: data)
    }

    private func validate(_ response: URLResponse) throws {
        guard let http = response as? HTTPURLResponse else { return }
        if http.statusCode == 401 { throw APIError.unauthorized }
        guard (200..<300).contains(http.statusCode) else {
            throw APIError.httpError(http.statusCode)
        }
    }
}

@MainActor
final class SessionStore: ObservableObject {
    @Published var isAuthenticated: Bool = KeychainStore.readToken() != nil
    @Published var profile: UserProfile?
    @Published var isSaving: Bool = false
    @Published var errorMessage: String?

    private let api = APIClient()

    func login(email: String, password: String) async {
        errorMessage = nil
        do {
            let token = try await api.login(email: email, password: password)
            try KeychainStore.saveToken(token)
            isAuthenticated = true
            await hydrateProfile()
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
            emailReminders: emailReminders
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

    func logout() {
        KeychainStore.clearToken()
        profile = nil
        isAuthenticated = false
    }
}

import Foundation

enum SessionHTTPGuard {
    static func validate(_ response: URLResponse, requestPath: String) throws {
        guard let http = response as? HTTPURLResponse else { return }

        let isAuthEndpoint = requestPath.hasSuffix("/api/auth/login")
            || requestPath.hasSuffix("/api/auth/register")
            || requestPath.hasSuffix("/api/auth/refresh")

        if http.statusCode == 401 && !isAuthEndpoint {
            Task { @MainActor in
                SessionExpiredBus.shared.notifyExpired(reason: "http_401:\(requestPath)")
            }
            throw APIError.unauthorized
        }

        guard (200..<300).contains(http.statusCode) else {
            throw APIError.httpError(http.statusCode)
        }
    }
}

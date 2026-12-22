import SwiftUI

enum ThemeMode: String, CaseIterable, Identifiable {
    case system
    case light
    case dark

    var id: String { rawValue }

    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .light: return .light
        case .dark: return .dark
        }
    }

    var label: String {
        switch self {
        case .system: return "Système"
        case .light: return "Jour"
        case .dark: return "Nuit"
        }
    }
}

enum AppLocale: String, CaseIterable, Identifiable {
    case system
    case fr
    case en
    case de

    var id: String { rawValue }

    var locale: Locale? {
        switch self {
        case .system: return nil
        case .fr: return Locale(identifier: "fr")
        case .en: return Locale(identifier: "en")
        case .de: return Locale(identifier: "de")
        }
    }

    var label: String {
        switch self {
        case .system: return "Système"
        case .fr: return "Français"
        case .en: return "English"
        case .de: return "Deutsch"
        }
    }
}

struct UserProfile: Codable, Equatable {
    let id: String?
    let email: String?
    var certificateName: String?
    var emailReminders: Bool?
}

struct AuthMeResponse: Codable {
    let user: UserProfile?
}

struct PatchMePayload: Codable {
    let certificateName: String?
    let emailReminders: Bool?
}

struct LoginRequest: Codable {
    let email: String
    let password: String
}

struct LoginResponse: Codable {
    let accessToken: String?
    let token: String?
    var resolvedToken: String? { accessToken ?? token }
}

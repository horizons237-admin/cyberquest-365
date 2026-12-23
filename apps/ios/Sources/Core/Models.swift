import SwiftUI

enum ThemeMode: String, CaseIterable, Identifiable {
    case system, light, dark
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
    case system, fr, en, de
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
    var username: String?
    var xp: Int?

    enum CodingKeys: String, CodingKey {
        case id, email, certificateName, emailReminders, username, xp, pseudo
    }

    init(id: String? = nil, email: String? = nil, certificateName: String? = nil,
         emailReminders: Bool? = nil, username: String? = nil, xp: Int? = nil) {
        self.id = id
        self.email = email
        self.certificateName = certificateName
        self.emailReminders = emailReminders
        self.username = username
        self.xp = xp
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decodeIfPresent(String.self, forKey: .id)
        email = try c.decodeIfPresent(String.self, forKey: .email)
        certificateName = try c.decodeIfPresent(String.self, forKey: .certificateName)
        emailReminders = try c.decodeIfPresent(Bool.self, forKey: .emailReminders)
        username = try c.decodeIfPresent(String.self, forKey: .username)
            ?? c.decodeIfPresent(String.self, forKey: .pseudo)
        xp = try c.decodeIfPresent(Int.self, forKey: .xp)
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encodeIfPresent(id, forKey: .id)
        try c.encodeIfPresent(email, forKey: .email)
        try c.encodeIfPresent(certificateName, forKey: .certificateName)
        try c.encodeIfPresent(emailReminders, forKey: .emailReminders)
        try c.encodeIfPresent(username, forKey: .username)
        try c.encodeIfPresent(xp, forKey: .xp)
    }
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

struct LabChallenge: Codable, Equatable {
    let type: String?
    let url: String?
    let sandboxUrl: String?
}

struct Lab: Codable, Identifiable, Equatable {
    let id: String
    let dayOfYear: Int?
    let month: Int?
    let dayOfMonth: Int?
    let title: String
    let category: String?
    let difficulty: Int?
    let xp: Int?
    let unlockAt: String?
    let maxScore: Int?
    let playable: Bool?
    let state: String?
    let score: Int?
    let xpEarned: Int?
    let description: String?
    let isToday: Bool?
    let content: String?
    let flagFormat: String?
    let theory: String?
    let challenge: LabChallenge?
}

struct LabSummary: Codable, Identifiable, Equatable {
    let id: String
    let dayOfYear: Int?
    let month: Int?
    let dayOfMonth: Int?
    let title: String
    let category: String?
    let difficulty: Int?
    let xp: Int?
    let state: String?
    let score: Int?
    let playable: Bool?
}

struct Season: Codable {
    let start: String?
    let resetAt: String?
    let testPhase: Bool?
}

struct NextLab: Codable {
    let id: String?
    let dayOfYear: Int?
    let title: String?
    let category: String?
    let unlockAt: String?
}

struct TodayResponse: Codable {
    let now: String?
    let season: Season?
    let today: Lab?
    let next: NextLab?
}

struct LabDetailResponse: Codable {
    let lab: Lab
}

struct LabListResponse: Codable {
    let labs: [LabSummary]?
    let total: Int?
}

struct SubmitFlagRequest: Codable {
    let flag: String
}

struct SubmitFlagResponse: Codable {
    let success: Bool?
    let message: String?
    let score: Int?
    let xpEarned: Int?
    let correct: Bool?
}

struct HintResponse: Codable {
    let hints: [String]?
    let remaining: Int?
}

struct LeaderboardEntry: Codable, Identifiable {
    var id: String { username ?? UUID().uuidString }
    let username: String?
    let xp: Int?
    let grade: String?
    let solved: Int?
    let labsDone: Int?
}

struct LeaderboardResponse: Codable {
    let entries: [LeaderboardEntry]?
    let leaderboard: [LeaderboardEntry]?
    var resolved: [LeaderboardEntry] { entries ?? leaderboard ?? [] }
}

struct RegisterRequest: Codable {
    let email: String
    let pseudo: String
    let password: String
}

struct FriendEntry: Codable, Identifiable, Equatable {
    var id: String { friendshipId.isEmpty ? "\(pseudo)-\(xp)" : friendshipId }
    let friendshipId: String
    let pseudo: String
    let xp: Int
    let solvedCount: Int

    enum CodingKeys: String, CodingKey {
        case friendshipId, pseudo, xp, solvedCount
    }

    init(friendshipId: String = "", pseudo: String = "", xp: Int = 0, solvedCount: Int = 0) {
        self.friendshipId = friendshipId
        self.pseudo = pseudo
        self.xp = xp
        self.solvedCount = solvedCount
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        friendshipId = try c.decodeIfPresent(String.self, forKey: .friendshipId) ?? ""
        pseudo = try c.decodeIfPresent(String.self, forKey: .pseudo) ?? ""
        xp = try c.decodeIfPresent(Int.self, forKey: .xp) ?? 0
        solvedCount = try c.decodeIfPresent(Int.self, forKey: .solvedCount) ?? 0
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(friendshipId, forKey: .friendshipId)
        try c.encode(pseudo, forKey: .pseudo)
        try c.encode(xp, forKey: .xp)
        try c.encode(solvedCount, forKey: .solvedCount)
    }
}

struct FriendsResponse: Codable {
    let friends: [FriendEntry]?
    let incoming: [FriendEntry]?
    let outgoing: [FriendEntry]?
}

struct InviteFriendRequest: Codable {
    let pseudo: String
}

struct DeleteAccountRequest: Codable {
    let confirmPseudo: String
}

struct FcmTokenRequest: Codable {
    let token: String
    let platform: String
}

struct FcmTokenResponse: Codable {
    let ok: Bool?
    let success: Bool?
    let message: String?
}

struct CertificateInfo: Codable, Equatable {
    let code: String?
    let recipientName: String?
    let issuedAt: String?
}

struct CertificateResponse: Codable {
    let certificate: CertificateInfo?
}

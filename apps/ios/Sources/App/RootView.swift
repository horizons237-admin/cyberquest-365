import SwiftUI

struct RootView: View {
    @StateObject private var session = SessionStore()
    @StateObject private var sessionBus = SessionExpiredBus.shared

    var body: some View {
        Group {
            if session.isAuthenticated {
                TabView {
                    HomeView(session: session)
                        .tabItem { Label("Accueil", systemImage: "house.fill") }

                    CalendarView()
                        .tabItem { Label("Calendrier", systemImage: "calendar") }

                    LeaderboardView()
                        .tabItem { Label("Classement", systemImage: "trophy.fill") }

                    NavigationStack {
                        ProfileView(session: session)
                    }
                    .tabItem { Label("Profil", systemImage: "person.crop.circle") }
                }
                .task {
                    await session.hydrateProfile()
                    PushRegistration.shared.requestPermissionAndRegister()
                    await PushRegistration.shared.syncWithBackendIfPossible()
                }
            } else {
                LoginView(session: session)
            }
        }
        .onReceive(sessionBus.$expirationEvent.compactMap { $0 }) { _ in
            session.logout()
        }
        .onOpenURL { url in
            // cyberquest://auth?token=…
            guard url.scheme == "cyberquest", url.host == "auth" else { return }
            let comps = URLComponents(url: url, resolvingAgainstBaseURL: false)
            let token = comps?.queryItems?.first(where: { $0.name == "token" })?.value
            guard let token, !token.isEmpty else { return }
            Task { await session.applyExternalToken(token) }
        }
    }
}

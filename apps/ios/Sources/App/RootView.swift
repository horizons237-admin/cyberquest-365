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
    }
}

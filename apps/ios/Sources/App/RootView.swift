import SwiftUI

struct RootView: View {
    @StateObject private var session = SessionStore()
    @StateObject private var sessionBus = SessionExpiredBus.shared

    var body: some View {
        Group {
            if session.isAuthenticated {
                TabView {
                    NavigationStack {
                        ProfileView(session: session)
                    }
                    .tabItem {
                        Label(String(localized: "profile.title"), systemImage: "person.crop.circle")
                    }
                }
                .task {
                    await session.hydrateProfile()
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

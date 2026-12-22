import SwiftUI

struct RootView: View {
    @StateObject private var session = SessionStore()

    var body: some View {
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
}

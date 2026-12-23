import SwiftUI

struct HomeView: View {
    @ObservedObject var session: SessionStore
    @State private var today: TodayResponse?
    @State private var loading = true
    @State private var error: String?
    @State private var path = NavigationPath()

    private let api = APIClient()

    var body: some View {
        NavigationStack(path: $path) {
            Group {
                if loading {
                    ProgressView("Chargement…")
                } else if let error {
                    ContentUnavailableView("Erreur", systemImage: "wifi.exclamationmark", description: Text(error))
                } else if let lab = today?.today {
                    List {
                        Section("Quête du jour") {
                            Button {
                                path.append(lab.id)
                            } label: {
                                VStack(alignment: .leading, spacing: 6) {
                                    Text(lab.title).font(.headline)
                                    HStack {
                                        if let cat = lab.category { Text(cat).font(.caption).foregroundStyle(.secondary) }
                                        if let d = lab.difficulty { Text("★ \(d)").font(.caption) }
                                        if let xp = lab.xp { Text("\(xp) XP").font(.caption.bold()) }
                                    }
                                    if let state = lab.state {
                                        Text(state).font(.caption2).foregroundStyle(.secondary)
                                    }
                                }
                            }
                        }
                        if let next = today?.next {
                            Section("Prochaine") {
                                Text(next.title ?? "—")
                                if let at = next.unlockAt {
                                    Text(at).font(.caption).foregroundStyle(.secondary)
                                }
                            }
                        }
                    }
                } else {
                    ContentUnavailableView("Pas de quête", systemImage: "calendar.badge.exclamationmark", description: Text("Aucune quête aujourd’hui."))
                }
            }
            .navigationTitle("CyberQuest 365")
            .navigationDestination(for: String.self) { labId in
                LabDetailView(labId: labId)
            }
            .refreshable { await load() }
            .task { await load() }
        }
    }

    private func load() async {
        guard let token = KeychainStore.readToken() else {
            error = "Non connecté"
            loading = false
            return
        }
        loading = true
        error = nil
        do {
            today = try await api.todayLab(token: token)
            loading = false
        } catch APIError.unauthorized {
            session.logout()
        } catch {
            self.error = error.localizedDescription
            loading = false
        }
    }
}

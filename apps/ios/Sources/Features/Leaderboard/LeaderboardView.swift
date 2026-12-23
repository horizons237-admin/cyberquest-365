import SwiftUI

struct LeaderboardView: View {
    @State private var entries: [LeaderboardEntry] = []
    @State private var period = "all"
    @State private var loading = true
    @State private var error: String?

    private let api = APIClient()
    private let periods = [("all", "All-time"), ("yearly", "Année"), ("monthly", "Mois")]

    var body: some View {
        NavigationStack {
            VStack {
                Picker("Période", selection: $period) {
                    ForEach(periods, id: \.0) { Text($0.1).tag($0.0) }
                }
                .pickerStyle(.segmented)
                .padding(.horizontal)
                .onChange(of: period) { _, _ in Task { await load() } }

                if loading {
                    Spacer()
                    ProgressView()
                    Spacer()
                } else if let error {
                    ContentUnavailableView("Erreur", systemImage: "wifi.exclamationmark", description: Text(error))
                } else {
                    List(Array(entries.enumerated()), id: \.element.id) { idx, e in
                        HStack {
                            Text("\(idx + 1)").frame(width: 28).foregroundStyle(.secondary)
                            VStack(alignment: .leading) {
                                Text(e.username ?? "—").font(.headline)
                                if let g = e.grade { Text(g).font(.caption).foregroundStyle(.secondary) }
                            }
                            Spacer()
                            Text("\(e.xp ?? 0) XP").font(.subheadline.bold())
                        }
                    }
                }
            }
            .navigationTitle("Classement")
            .task { await load() }
            .refreshable { await load() }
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
            entries = try await api.leaderboard(token: token, period: period)
            loading = false
        } catch {
            self.error = error.localizedDescription
            loading = false
        }
    }
}

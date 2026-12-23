import SwiftUI

struct CalendarView: View {
    @State private var month = Calendar.current.component(.month, from: Date())
    @State private var year = Calendar.current.component(.year, from: Date())
    @State private var labs: [LabSummary] = []
    @State private var loading = true
    @State private var error: String?
    @State private var path = NavigationPath()

    private let api = APIClient()

    var body: some View {
        NavigationStack(path: $path) {
            VStack {
                HStack {
                    Button {
                        shiftMonth(-1)
                    } label: { Image(systemName: "chevron.left") }
                    Spacer()
                    Text(monthTitle).font(.headline)
                    Spacer()
                    Button {
                        shiftMonth(1)
                    } label: { Image(systemName: "chevron.right") }
                }
                .padding(.horizontal)

                if loading {
                    Spacer()
                    ProgressView()
                    Spacer()
                } else if let error {
                    ContentUnavailableView("Erreur", systemImage: "wifi.exclamationmark", description: Text(error))
                } else if labs.isEmpty {
                    ContentUnavailableView("Aucune quête", systemImage: "calendar", description: Text("Pas de labs ce mois-ci."))
                } else {
                    List(labs) { lab in
                        Button {
                            if lab.playable == true || lab.state == "solved" {
                                path.append(lab.id)
                            }
                        } label: {
                            HStack {
                                Text("\(lab.dayOfMonth ?? 0)")
                                    .font(.headline)
                                    .frame(width: 36, height: 36)
                                    .background(Color.green.opacity(0.15))
                                    .clipShape(RoundedRectangle(cornerRadius: 8))
                                VStack(alignment: .leading) {
                                    Text(lab.title)
                                    Text("\(lab.category ?? "") · \(lab.xp ?? 0) XP")
                                        .font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: icon(for: lab.state))
                                    .foregroundStyle(lab.state == "solved" ? .green : .secondary)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Calendrier")
            .navigationDestination(for: String.self) { LabDetailView(labId: $0) }
            .task(id: month) { await load() }
        }
    }

    private var monthTitle: String {
        var c = DateComponents()
        c.year = year
        c.month = month
        c.day = 1
        let d = Calendar.current.date(from: c) ?? Date()
        let f = DateFormatter()
        f.locale = .current
        f.setLocalizedDateFormatFromTemplate("MMMM yyyy")
        return f.string(from: d)
    }

    private func shiftMonth(_ delta: Int) {
        var m = month + delta
        var y = year
        if m < 1 { m = 12; y -= 1 }
        if m > 12 { m = 1; y += 1 }
        month = m
        year = y
    }

    private func icon(for state: String?) -> String {
        switch state?.lowercased() {
        case "solved": return "checkmark.circle.fill"
        case "locked": return "lock.fill"
        case "missed": return "xmark.circle"
        default: return "circle"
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
            let all = try await api.listLabs(token: token, month: month)
            labs = all.filter { ($0.month ?? month) == month }.sorted { ($0.dayOfMonth ?? 0) < ($1.dayOfMonth ?? 0) }
            loading = false
        } catch {
            self.error = error.localizedDescription
            loading = false
        }
    }
}

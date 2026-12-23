import SwiftUI

struct LabDetailView: View {
    let labId: String
    @State private var lab: Lab?
    @State private var flag = ""
    @State private var loading = true
    @State private var submitting = false
    @State private var message: String?
    @State private var error: String?
    @State private var hints: [String] = []

    private let api = APIClient()

    var body: some View {
        Group {
            if loading {
                ProgressView()
            } else if let error, lab == nil {
                ContentUnavailableView("Erreur", systemImage: "exclamationmark.triangle", description: Text(error))
            } else if let lab {
                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Text(lab.title).font(.title2.bold())
                        HStack(spacing: 12) {
                            if let c = lab.category { Label(c, systemImage: "folder") }
                            if let d = lab.difficulty { Label("\(d)", systemImage: "star") }
                            if let xp = lab.xp { Label("\(xp) XP", systemImage: "bolt") }
                        }
                        .font(.caption)
                        .foregroundStyle(.secondary)

                        if let theory = lab.theory, !theory.isEmpty {
                            Text("Théorie").font(.headline)
                            Text(theory)
                        }
                        if let content = lab.content ?? lab.description, !content.isEmpty {
                            Text("Challenge").font(.headline)
                            Text(content)
                        }
                        if let fmt = lab.flagFormat {
                            Text("Format: \(fmt)").font(.caption).foregroundStyle(.secondary)
                        }

                        if lab.playable == true || lab.state != "locked" {
                            TextField("Flag", text: $flag)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .textFieldStyle(.roundedBorder)
                            Button {
                                Task { await submit() }
                            } label: {
                                if submitting { ProgressView() } else { Text("Valider") }
                            }
                            .buttonStyle(.borderedProminent)
                            .disabled(flag.isEmpty || submitting)

                            Button("Demander un indice") {
                                Task { await requestHint() }
                            }
                            .disabled(submitting)
                        }

                        if let message {
                            Text(message).foregroundStyle(.green)
                        }
                        ForEach(Array(hints.enumerated()), id: \.offset) { i, h in
                            Text("Indice \(i + 1): \(h)").font(.callout)
                        }

                        if let urlStr = lab.challenge?.sandboxUrl ?? lab.challenge?.url,
                           let url = URL(string: urlStr) {
                            Link("Ouvrir la sandbox", destination: url)
                        }
                    }
                    .padding()
                }
            }
        }
        .navigationTitle("Quête")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
    }

    private func load() async {
        guard let token = KeychainStore.readToken() else {
            error = "Non connecté"
            loading = false
            return
        }
        loading = true
        do {
            lab = try await api.getLab(token: token, id: labId)
            loading = false
        } catch {
            self.error = error.localizedDescription
            loading = false
        }
    }

    private func submit() async {
        guard let token = KeychainStore.readToken() else { return }
        submitting = true
        message = nil
        defer { submitting = false }
        do {
            let res = try await api.submitFlag(token: token, labId: labId, flag: flag)
            if res.correct == true || res.success == true {
                let xp = res.xpEarned.map { "+\($0) XP" } ?? ""
                message = "Correct ! \(xp)"
            } else {
                message = res.message ?? "Incorrect"
            }
        } catch {
            message = error.localizedDescription
        }
    }

    private func requestHint() async {
        guard let token = KeychainStore.readToken() else { return }
        do {
            let res = try await api.getHints(token: token, labId: labId)
            hints = res.hints ?? []
        } catch {
            message = error.localizedDescription
        }
    }
}

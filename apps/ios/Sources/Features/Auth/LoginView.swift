import SwiftUI

struct LoginView: View {
    @ObservedObject var session: SessionStore
    @State private var email = ""
    @State private var password = ""
    @State private var googleEnabled = false

    private var googleAuthURL: URL? {
        let base = (Bundle.main.object(forInfoDictionaryKey: "CQ365ApiBaseURL") as? String)
            ?? "https://cyberquest365.horizons237.info"
        let trimmed = base.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        return URL(string: "\(trimmed)/api/auth/google?client=mobile")
    }

    var body: some View {
        NavigationStack {
            Form {
                Section(String(localized: "auth.login")) {
                    TextField("Email", text: $email)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                    SecureField("Password", text: $password)
                }

                if let error = session.errorMessage {
                    Section {
                        Text(error).foregroundStyle(.red)
                    }
                }

                Section {
                    Button(String(localized: "auth.login")) {
                        Task { await session.login(email: email, password: password) }
                    }
                    .disabled(email.isEmpty || password.isEmpty)

                    if googleEnabled, let url = googleAuthURL {
                        Link(destination: url) {
                            Label("Continuer avec Google", systemImage: "globe")
                        }
                    }

                    NavigationLink("Créer un compte") {
                        RegisterView(session: session)
                    }
                }
            }
            .navigationTitle("CyberQuest 365")
            .task {
                await loadGoogleEnabled()
            }
        }
    }

    private func loadGoogleEnabled() async {
        let enabledURL = (Bundle.main.object(forInfoDictionaryKey: "CQ365ApiBaseURL") as? String)
            .map { $0.trimmingCharacters(in: CharacterSet(charactersIn: "/")) + "/api/auth/google/enabled" }
            .flatMap { URL(string: $0) }
        guard let enabledURL else { return }
        do {
            let (data, _) = try await URLSession.shared.data(from: enabledURL)
            if let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let enabled = json["enabled"] as? Bool {
                await MainActor.run { googleEnabled = enabled }
            }
        } catch {
            // leave hidden on failure
        }
    }
}

import SwiftUI

struct ProfileView: View {
    @ObservedObject var session: SessionStore
    @AppStorage("cq365_theme_mode") private var themeModeRaw: String = ThemeMode.system.rawValue
    @AppStorage("cq365_app_locale") private var appLocaleRaw: String = AppLocale.system.rawValue

    @State private var certificateName = ""
    @State private var emailReminders = false
    @State private var deleteConfirm = ""
    @State private var deleting = false

    var body: some View {
        Form {
            Section {
                NavigationLink {
                    FriendsView()
                } label: {
                    Label("Amis", systemImage: "person.2")
                }
            }

            Section(String(localized: "profile.title")) {
                TextField(String(localized: "profile.certificate_name"), text: $certificateName)
                Toggle(String(localized: "profile.email_reminders"), isOn: $emailReminders)
                Button {
                    Task {
                        await session.savePreferences(
                            certificateName: certificateName,
                            emailReminders: emailReminders
                        )
                    }
                } label: {
                    if session.isSaving {
                        ProgressView()
                    } else {
                        Text(String(localized: "profile.save"))
                    }
                }
                .disabled(session.isSaving)
            }

            Section("Apparence & Langue") {
                Picker("Thème", selection: $themeModeRaw) {
                    ForEach(ThemeMode.allCases) { mode in
                        Text(mode.label).tag(mode.rawValue)
                    }
                }
                Picker("Langue", selection: $appLocaleRaw) {
                    ForEach(AppLocale.allCases) { lang in
                        Text(lang.label).tag(lang.rawValue)
                    }
                }
            }

            if let error = session.errorMessage {
                Section {
                    Text(error).foregroundStyle(.red)
                }
            }

            Section {
                Button("Déconnexion", role: .destructive) {
                    session.logout()
                }
            }

            Section("Zone dangereuse") {
                Text("Saisis ton pseudo pour confirmer la suppression définitive du compte.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                TextField("Pseudo de confirmation", text: $deleteConfirm)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                Button("Supprimer mon compte", role: .destructive) {
                    Task {
                        deleting = true
                        _ = await session.deleteAccount(confirmPseudo: deleteConfirm)
                        deleting = false
                    }
                }
                .disabled(deleting || !canDelete)
            }
        }
        .navigationTitle(String(localized: "profile.title"))
        .onAppear { syncFromSession() }
        .onChange(of: session.profile) { _, _ in syncFromSession() }
    }

    private var canDelete: Bool {
        guard let expected = session.profile?.username, !expected.isEmpty else {
            return !deleteConfirm.isEmpty
        }
        return deleteConfirm.lowercased() == expected.lowercased()
    }

    private func syncFromSession() {
        certificateName = session.profile?.certificateName ?? ""
        emailReminders = session.profile?.emailReminders ?? false
    }
}

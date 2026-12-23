import SwiftUI

struct RegisterView: View {
    @ObservedObject var session: SessionStore
    @Environment(\.dismiss) private var dismiss
    @State private var email = ""
    @State private var username = ""
    @State private var password = ""

    var body: some View {
        Form {
            Section("Créer un compte") {
                TextField("Pseudo", text: $username)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("Email", text: $email)
                    .textInputAutocapitalization(.never)
                    .keyboardType(.emailAddress)
                SecureField("Mot de passe", text: $password)
            }
            if let error = session.errorMessage {
                Section { Text(error).foregroundStyle(.red) }
            }
            Section {
                Button("S'inscrire") {
                    Task {
                        await session.register(email: email, username: username, password: password)
                        if session.isAuthenticated { dismiss() }
                    }
                }
                .disabled(email.isEmpty || username.isEmpty || password.count < 6)
            }
        }
        .navigationTitle("Inscription")
        .navigationBarTitleDisplayMode(.inline)
    }
}

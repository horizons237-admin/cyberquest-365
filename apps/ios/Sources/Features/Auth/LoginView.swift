import SwiftUI

struct LoginView: View {
    @ObservedObject var session: SessionStore
    @State private var email = ""
    @State private var password = ""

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

                    NavigationLink("Créer un compte") {
                        RegisterView(session: session)
                    }
                }
            }
            .navigationTitle("CyberQuest 365")
        }
    }
}

import SwiftUI

struct FriendsView: View {
    @State private var data: FriendsResponse?
    @State private var invitePseudo = ""
    @State private var loading = true
    @State private var message: String?
    @State private var error: String?

    private let api = APIClient()

    var body: some View {
        List {
            Section("Inviter") {
                HStack {
                    TextField("Pseudo", text: $invitePseudo)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button("Envoyer") {
                        Task { await invite() }
                    }
                    .disabled(invitePseudo.isEmpty)
                }
                if let message { Text(message).font(.caption).foregroundStyle(.green) }
            }

            if loading {
                Section { ProgressView() }
            } else if let error {
                Section { Text(error).foregroundStyle(.red) }
            } else {
                Section("Amis") {
                    let friends = data?.friends ?? []
                    if friends.isEmpty {
                        Text("Aucun ami pour l’instant").foregroundStyle(.secondary)
                    } else {
                        ForEach(friends) { f in
                            HStack {
                                Text(f.pseudo)
                                Spacer()
                                Text("\(f.xp) XP · \(f.solvedCount) labs")
                                    .font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section("Demandes reçues") {
                    let incoming = data?.incoming ?? []
                    if incoming.isEmpty {
                        Text("Aucune").foregroundStyle(.secondary)
                    } else {
                        ForEach(incoming) { f in
                            HStack {
                                Text(f.pseudo)
                                Spacer()
                                Button("Accepter") {
                                    Task { await accept(f.friendshipId) }
                                }
                            }
                        }
                    }
                }
                Section("Demandes envoyées") {
                    let outgoing = data?.outgoing ?? []
                    if outgoing.isEmpty {
                        Text("Aucune").foregroundStyle(.secondary)
                    } else {
                        ForEach(outgoing) { f in
                            Text(f.pseudo).foregroundStyle(.secondary)
                        }
                    }
                }
            }
        }
        .navigationTitle("Amis")
        .task { await load() }
        .refreshable { await load() }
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
            data = try await api.getFriends(token: token)
            loading = false
        } catch {
            self.error = error.localizedDescription
            loading = false
        }
    }

    private func invite() async {
        guard let token = KeychainStore.readToken() else { return }
        message = nil
        do {
            try await api.inviteFriend(token: token, pseudo: invitePseudo)
            message = "Invitation envoyée"
            invitePseudo = ""
            await load()
        } catch {
            message = error.localizedDescription
        }
    }

    private func accept(_ id: String) async {
        guard let token = KeychainStore.readToken() else { return }
        do {
            try await api.acceptFriend(token: token, friendshipId: id)
            await load()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

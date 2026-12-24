package com.horizons237.cyberquest365.ui.screens.profile

import com.horizons237.cyberquest365.ui.theme.ThemePreferences

import com.horizons237.cyberquest365.ui.theme.ThemeMode

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.horizons237.cyberquest365.BuildConfig
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.data.model.DeleteAccountRequest
import com.horizons237.cyberquest365.data.model.FriendEntry
import com.horizons237.cyberquest365.data.model.Grade
import com.horizons237.cyberquest365.data.model.InviteFriendRequest
import com.horizons237.cyberquest365.data.model.MeResponse
import com.horizons237.cyberquest365.data.model.PatchMeRequest
import com.horizons237.cyberquest365.ui.theme.CqGreen
import kotlinx.coroutines.launch

@Composable
fun ProfileScreen(
    onLogout: () -> Unit,
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    onThemeModeChange: (ThemeMode) -> Unit = {}
) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    val scope = rememberCoroutineScope()
    val api = app.api

    var me by remember { mutableStateOf<MeResponse?>(null) }
    var grades by remember { mutableStateOf<List<Grade>>(emptyList()) }
    var friends by remember { mutableStateOf<List<FriendEntry>>(emptyList()) }
    var incomingFriends by remember { mutableStateOf<List<FriendEntry>>(emptyList()) }

    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var retryTrigger by remember { mutableIntStateOf(0) }

    var pseudoInput by remember { mutableStateOf("") }
    var certificateNameInput by remember { mutableStateOf("") }
    var emailReminders by remember { mutableStateOf(false) }
    var pushEnabled by remember {
        mutableStateOf(
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
            } else {
                true
            }
        )
    }
    var inviteInput by remember { mutableStateOf("") }
    var deleteConfirmInput by remember { mutableStateOf("") }
    var statusMessage by remember { mutableStateOf<String?>(null) }
    var busyAction by remember { mutableStateOf(false) }

    suspend fun refreshFriends() {
        runCatching {
            val res = api.getFriends()
            if (res.isSuccessful) {
                val body = res.body()
                friends = body?.friends.orEmpty()
                incomingFriends = body?.incoming.orEmpty()
            }
        }
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        pushEnabled = granted
        scope.launch {
            runCatching {
                if (granted) {
                    statusMessage = "Notifications push activées sur cet appareil."
                } else {
                    api.unregisterFcmToken()
                    statusMessage = "Permission notifications refusée."
                }
            }
        }
    }

    LaunchedEffect(retryTrigger) {
        loading = true
        error = null
        statusMessage = null
        app.authRepository.me().fold(
            onSuccess = { loaded ->
                me = loaded
                loaded.user?.let { u ->
                    pseudoInput = u.username
                    certificateNameInput = u.certificateName?.takeIf { it.isNotBlank() } ?: u.username
                    u.emailReminders?.let { emailReminders = it }
                }
                runCatching {
                    val gRes = api.getGrades()
                    if (gRes.isSuccessful) grades = gRes.body()?.grades.orEmpty()
                }
                refreshFriends()
                loading = false
            },
            onFailure = {
                error = it.message ?: "Erreur de chargement du profil"
                loading = false
            }
        )
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "Profil",
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold
            )
        }

        when {
            loading -> item {
                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = CqGreen)
                }
            }

            error != null -> item {
                val errMsg = error ?: "Erreur inconnue"
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(errMsg, color = MaterialTheme.colorScheme.error)
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Button(onClick = { retryTrigger++ }) { Text("Réessayer") }
                        OutlinedButton(
                            onClick = {
                                scope.launch {
                                    app.authRepository.logout()
                                    onLogout()
                                }
                            }
                        ) { Text("Déconnexion") }
                    }
                }
            }

            me != null -> {
                val u = me?.user
                val s = me?.stats
                if (u == null) {
                    item {
                        Text("Profil indisponible", color = MaterialTheme.colorScheme.error)
                    }
                } else {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    text = u.username.ifBlank { "Utilisateur" },
                                    style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    text = u.email.ifBlank { "—" },
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Text(
                                    text = "Grade : ${u.grade ?: "Novice"}",
                                    color = CqGreen,
                                    fontWeight = FontWeight.Medium
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text("${u.xp} XP", fontWeight = FontWeight.SemiBold)
                                    s?.let {
                                        Text("${it.totalSolved}/365 quêtes")
                                        Text("Série : ${it.currentStreak} (max ${it.bestStreak})")
                                    }
                                }
                                s?.rank?.let { r -> Text("Rang : #$r") }

                                val labsDone = s?.totalSolved ?: 0
                                val certMin = 100
                                Text(
                                    text = if (labsDone >= certMin)
                                        "Certificat débloqué ($labsDone/$certMin quêtes)."
                                    else
                                        "Aperçu disponible · $labsDone/$certMin quêtes pour le certificat officiel.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                                OutlinedButton(
                                    onClick = {
                                        val url = "${BuildConfig.BASE_URL.trimEnd('/')}/certificate"
                                        CustomTabsIntent.Builder().build()
                                            .launchUrl(context, Uri.parse(url))
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Voir le spécimen / certificat")
                                }
                                if (labsDone >= certMin) {
                                    OutlinedButton(
                                        onClick = {
                                            scope.launch {
                                                busyAction = true
                                                runCatching {
                                                    val res = api.issueCertificate()
                                                    statusMessage = if (res.isSuccessful) {
                                                        val code = res.body()?.certificate?.code
                                                        if (code != null) "Certificat prêt : $code" else "Certificat généré."
                                                    } else {
                                                        val errBody = res.errorBody()?.string().orEmpty()
                                                        when {
                                                            "certificateLocked" in errBody ->
                                                                "Encore des quêtes à valider avant le certificat officiel."
                                                            else -> "Impossible d'émettre le certificat (${res.code()})."
                                                        }
                                                    }
                                                }.onFailure {
                                                    statusMessage = it.message ?: "Erreur certificat."
                                                }
                                                busyAction = false
                                            }
                                        },
                                        enabled = !busyAction,
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text("Générer mon certificat")
                                    }
                                }
                            }
                        }
                    }

                    if (grades.isNotEmpty()) {
                        item {
                            GradesCard(grades = grades, currentXp = u.xp)
                        }
                    }

                    item {
                        FriendsCard(
                            pseudo = u.username,
                            inviteInput = inviteInput,
                            onInviteInputChange = { inviteInput = it },
                            onInviteClick = {
                                val target = inviteInput.trim()
                                if (target.isNotEmpty()) {
                                    scope.launch {
                                        busyAction = true
                                        runCatching {
                                            val res = api.inviteFriend(InviteFriendRequest(target))
                                            statusMessage = if (res.isSuccessful) {
                                                inviteInput = ""
                                                refreshFriends()
                                                "Invitation envoyée à @$target."
                                            } else {
                                                "Échec invitation (${res.code()})."
                                            }
                                        }.onFailure {
                                            statusMessage = it.message ?: "Erreur invitation."
                                        }
                                        busyAction = false
                                    }
                                }
                            },
                            friends = friends,
                            incoming = incomingFriends,
                            onAccept = { id ->
                                scope.launch {
                                    runCatching {
                                        if (api.acceptFriend(id).isSuccessful) {
                                            refreshFriends()
                                            statusMessage = "Ami accepté."
                                        }
                                    }
                                }
                            },
                            onRemove = { id ->
                                scope.launch {
                                    runCatching {
                                        if (api.removeFriend(id).isSuccessful) {
                                            refreshFriends()
                                            statusMessage = "Relation mise à jour."
                                        }
                                    }
                                }
                            }
                        )
                    }

                    item {
                        ProfileSettingsCard(
                            pseudoInput = pseudoInput,
                            onPseudoChange = { pseudoInput = it },
                            onSavePseudo = {
                                scope.launch {
                                    busyAction = true
                                    runCatching {
                                        val res = api.patchMe(PatchMeRequest(pseudo = pseudoInput.trim()))
                                        if (res.isSuccessful) {
                                            res.body()?.let { me = it }
                                            statusMessage = "Pseudo mis à jour."
                                        } else {
                                            statusMessage = "Erreur pseudo (${res.code()})."
                                        }
                                    }.onFailure { statusMessage = it.message ?: "Erreur réseau." }
                                    busyAction = false
                                }
                            },
                            certificateNameInput = certificateNameInput,
                            onCertificateNameChange = { certificateNameInput = it },
                            onSaveCertificateName = {
                                scope.launch {
                                    busyAction = true
                                    runCatching {
                                        val res = api.patchMe(PatchMeRequest(certificateName = certificateNameInput.trim()))
                                        if (res.isSuccessful) {
                                            res.body()?.let { me = it }
                                            statusMessage = "Nom sur le certificat enregistré."
                                        } else {
                                            statusMessage = "Erreur certificat (${res.code()})."
                                        }
                                    }.onFailure { statusMessage = it.message ?: "Erreur réseau." }
                                    busyAction = false
                                }
                            },
                            emailReminders = emailReminders,
                            onEmailRemindersChange = { checked ->
                                emailReminders = checked
                                scope.launch {
                                    runCatching {
                                        val res = api.patchMe(PatchMeRequest(emailReminders = checked))
                                        statusMessage = if (res.isSuccessful) {
                                            res.body()?.let { updated ->
                                                me = updated
                                                updated.user?.emailReminders?.let { emailReminders = it }
                                            }
                                            "Rappels e-mail ${if (checked) "activés" else "désactivés"}."
                                        } else {
                                            "Erreur rappels (${res.code()})."
                                        }
                                    }
                                }
                            },
                            emailAddress = u.email,
                            pushEnabled = pushEnabled,
                            onPushToggle = { enable ->
                                if (enable && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    pushEnabled = enable
                                    scope.launch {
                                        runCatching {
                                            if (!enable) {
                                                api.unregisterFcmToken()
                                                statusMessage = "Notifications push désactivées."
                                            } else {
                                                statusMessage = "Notifications push actives."
                                            }
                                        }
                                    }
                                }
                            },
                            statusMessage = statusMessage,
                            themeMode = themeMode,
                            onThemeModeChange = { mode ->
                                ThemePreferences.save(context, mode)
                                onThemeModeChange(mode)
                            }
                        )
                    }

                    item {
                        DeleteAccountCard(
                            expectedPseudo = u.username,
                            confirmInput = deleteConfirmInput,
                            onConfirmInputChange = { deleteConfirmInput = it },
                            onDeleteConfirm = {
                                scope.launch {
                                    busyAction = true
                                    runCatching {
                                        val res = api.deleteAccount(DeleteAccountRequest(deleteConfirmInput))
                                        if (res.isSuccessful) {
                                            app.authRepository.logout()
                                            onLogout()
                                        } else {
                                            statusMessage = "Suppression refusée (${res.code()})."
                                        }
                                    }.onFailure {
                                        statusMessage = it.message ?: "Erreur suppression."
                                    }
                                    busyAction = false
                                }
                            }
                        )
                    }

                    if (u.role.equals("ADMIN", ignoreCase = true)) {
                        item {
                            Button(
                                onClick = {
                                    context.startActivity(
                                        Intent(
                                            Intent.ACTION_VIEW,
                                            Uri.parse("${BuildConfig.BASE_URL.trimEnd('/')}/admin")
                                        )
                                    )
                                },
                                modifier = Modifier.fillMaxWidth()
                            ) { Text("Administration (web)") }
                        }
                    }
                }
            }
        }

        item {
            Text(
                text = "Version ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 8.dp)
            )
        }
    }
}

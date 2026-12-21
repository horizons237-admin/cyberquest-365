package com.horizons237.cyberquest365.ui.screens.profile

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.horizons237.cyberquest365.BuildConfig
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.data.model.MeResponse
import com.horizons237.cyberquest365.ui.theme.CqGreen
import kotlinx.coroutines.launch

@Composable
fun ProfileScreen(onLogout: () -> Unit) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    val scope = rememberCoroutineScope()

    var me by remember { mutableStateOf<MeResponse?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var retryTrigger by remember { mutableIntStateOf(0) }

    LaunchedEffect(retryTrigger) {
        loading = true
        error = null
        app.authRepository.me().fold(
            onSuccess = { me = it; loading = false },
            onFailure = { error = it.message ?: "Erreur de chargement du profil"; loading = false }
        )
    }

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Profil", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(16.dp))

        when {
            loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = CqGreen)
            }
            error != null -> {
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
                val currentMe = me
                val u = currentMe?.user
                val s = currentMe?.stats
                if (u == null) {
                    Text("Profil indisponible", color = MaterialTheme.colorScheme.error)
                } else {
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(u.username.ifBlank { "Utilisateur" }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Text(u.email.ifBlank { "—" }, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("Grade : ${u.grade ?: "Novice"}", color = CqGreen, fontWeight = FontWeight.Medium)
                            Text("XP : ${u.xp}")
                            s?.let {
                                Text("Résolues : ${it.totalSolved}")
                                Text("Série : ${it.currentStreak} (meilleure ${it.bestStreak})")
                                it.rank?.let { r -> Text("Rang : #$r") }
                            }
                        }
                    }
                    if (u.role.equals("ADMIN", ignoreCase = true)) {
                        Spacer(Modifier.height(12.dp))
                        Button(
                            onClick = {
                                context.startActivity(
                                    Intent(
                                        Intent.ACTION_VIEW,
                                        Uri.parse("https://cyberquest365.horizons237.info/admin")
                                    )
                                )
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Panneau Admin (Web)")
                        }
                    }
                    Spacer(Modifier.height(24.dp))
                    OutlinedButton(
                        onClick = {
                            scope.launch {
                                app.authRepository.logout()
                                onLogout()
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Déconnexion") }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Text(
            text = "Version ${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

package com.horizons237.cyberquest365.ui.screens.profile

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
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

    LaunchedEffect(Unit) {
        app.authRepository.me().fold(
            onSuccess = { me = it; loading = false },
            onFailure = { error = it.message; loading = false }
        )
    }

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Profil", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(16.dp))

        when {
            loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = CqGreen)
            }
            error != null -> Text(error!!, color = MaterialTheme.colorScheme.error)
            me != null -> {
                val u = me!!.user
                val s = me!!.stats
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(u.username, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Text(u.email, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("Grade : ${u.grade ?: "Novice"}", color = CqGreen, fontWeight = FontWeight.Medium)
                        Text("XP : ${u.xp}")
                        s?.let {
                            Text("Résolues : ${it.totalSolved}")
                            Text("Série : ${it.currentStreak} (meilleure ${it.bestStreak})")
                            it.rank?.let { r -> Text("Rang : #$r") }
                        }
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
}

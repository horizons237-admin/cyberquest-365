package com.horizons237.cyberquest365.ui.screens.leaderboard

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.data.model.LeaderboardEntry
import com.horizons237.cyberquest365.ui.theme.CqGreen

@Composable
fun LeaderboardScreen() {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp

    var period by remember { mutableStateOf("all") }
    var entries by remember { mutableStateOf<List<LeaderboardEntry>>(emptyList()) }
    var me by remember { mutableStateOf<LeaderboardEntry?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(period) {
        loading = true; error = null
        app.leaderboardRepository.get(period).fold(
            onSuccess = { entries = it.entries; me = it.me; loading = false },
            onFailure = { error = it.message; loading = false }
        )
    }

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Classement", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("all" to "All-time", "yearly" to "Année", "monthly" to "Mois").forEach { (key, label) ->
                FilterChip(selected = period == key, onClick = { period = key }, label = { Text(label) })
            }
        }
        Spacer(Modifier.height(12.dp))

        me?.let {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                modifier = Modifier.fillMaxWidth()) {
                Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("#${it.rank}", fontWeight = FontWeight.Bold, color = CqGreen)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(it.username, fontWeight = FontWeight.SemiBold)
                        Text("${it.xp} XP · ${it.solved} résolues", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
        }

        when {
            loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = CqGreen)
            }
            error != null -> Text(error!!, color = MaterialTheme.colorScheme.error)
            else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                items(entries) { e ->
                    ListItem(
                        headlineContent = { Text(e.username) },
                        supportingContent = { Text("${e.xp} XP · grade ${e.grade ?: "—"}") },
                        leadingContent = { Text("#${e.rank}", fontWeight = FontWeight.Bold, color = CqGreen) }
                    )
                }
            }
        }
    }
}

package com.horizons237.cyberquest365.ui.screens.home

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.data.model.Lab
import com.horizons237.cyberquest365.data.model.LabSummary
import com.horizons237.cyberquest365.data.model.TodayResponse
import com.horizons237.cyberquest365.ui.theme.CqGreen
import kotlinx.coroutines.launch

@Composable
fun HomeScreen(onLabClick: (String) -> Unit, onLoginClick: () -> Unit) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    val scope = rememberCoroutineScope()

    var today by remember { mutableStateOf<TodayResponse?>(null) }
    var reloadNonce by remember { mutableIntStateOf(0) }
    var labs by remember { mutableStateOf<List<LabSummary>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    fun reload() {
        loading = true; error = null
        scope.launch {
            val t = app.labRepository.today()
            val l = app.labRepository.listLabs()
            t.onSuccess { today = it }.onFailure { error = it.message }
            l.onSuccess { labs = it.labs }.onFailure { if (error == null) error = it.message }
            loading = false
        }
    }

    LaunchedEffect(reloadNonce) { reload() }

    if (loading) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = CqGreen)
        }
        return
    }

    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text("CyberQuest 365", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = CqGreen)
            Text("Un lab par jour", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
        }

        if (error != null) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer)) {
                    Column(Modifier.padding(16.dp)) {
                        Text(error!!, color = MaterialTheme.colorScheme.onErrorContainer)
                        TextButton(onClick = { reload() }) { Text("Réessayer") }
                        TextButton(onClick = onLoginClick) { Text("Se connecter") }
                    }
                }
            }
        }

        today?.today?.let { lab ->
            item {
                Text("Quête du jour", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                TodayCard(lab = lab, onClick = { onLabClick(lab.id) })
            }
        }

        today?.next?.let { next ->
            item {
                CountdownBox(
                    label = "Prochaine quête",
                    targetIso = next.unlockAt,
                    serverNowIso = today?.now,
                    note = "${next.title} · 00:00 UTC",
                    onDone = { reloadNonce += 1 },
                )
            }
        }

        if (labs.isNotEmpty()) {
            item {
                Spacer(Modifier.height(8.dp))
                Text("Calendrier (${labs.size})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            }
            items(labs, key = { it.id }) { lab ->
                LabRow(lab = lab, onClick = { if (lab.playable || lab.state != "locked") onLabClick(lab.id) })
            }
        }
    }
}

@Composable
private fun TodayCard(lab: Lab, onClick: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
        Column(Modifier.padding(16.dp)) {
            Text(lab.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text("${lab.category} · difficulté ${lab.difficulty} · ${lab.xp} XP",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            lab.description?.let {
                Spacer(Modifier.height(8.dp))
                Text(it, style = MaterialTheme.typography.bodyMedium, maxLines = 3)
            }
            Spacer(Modifier.height(8.dp))
            Text("État : ${lab.state}", style = MaterialTheme.typography.labelMedium, color = CqGreen)
        }
    }
}

@Composable
private fun LabRow(lab: LabSummary, onClick: () -> Unit) {
    ListItem(
        headlineContent = { Text(lab.title) },
        supportingContent = { Text("J${lab.dayOfYear} · ${lab.category} · ${lab.xp} XP") },
        leadingContent = {
            when (lab.state) {
                "solved" -> Icon(Icons.Default.CheckCircle, null, tint = CqGreen)
                "locked" -> Icon(Icons.Default.Lock, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                else -> Text("${lab.dayOfMonth}", style = MaterialTheme.typography.titleMedium)
            }
        },
        modifier = Modifier.clickable(enabled = lab.state != "locked", onClick = onClick)
    )
}

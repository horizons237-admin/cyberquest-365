package com.horizons237.cyberquest365.ui.screens.calendar

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.outlined.Circle
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.R
import com.horizons237.cyberquest365.data.model.LabSummary
import com.horizons237.cyberquest365.ui.theme.CqGreen
import kotlinx.coroutines.launch
import java.time.YearMonth
import java.time.format.TextStyle
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CalendarScreen(onLabClick: (String) -> Unit) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    val scope = rememberCoroutineScope()

    var month by remember { mutableStateOf(YearMonth.now()) }
    var labs by remember { mutableStateOf<List<LabSummary>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    fun load(m: YearMonth) {
        scope.launch {
            loading = true
            error = null
            app.labRepository.listLabs(month = m.monthValue).fold(
                onSuccess = { body ->
                    labs = body.labs
                        .filter { it.month == m.monthValue }
                        .sortedBy { it.dayOfMonth }
                    loading = false
                },
                onFailure = {
                    error = it.message
                    labs = emptyList()
                    loading = false
                }
            )
        }
    }

    LaunchedEffect(month) { load(month) }

    val locale = Locale.getDefault()
    val monthTitle = month.month.getDisplayName(TextStyle.FULL, locale)
        .replaceFirstChar { if (it.isLowerCase()) it.titlecase(locale) else it.toString() } +
        " ${month.year}"

    Column(Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text(stringResource(R.string.calendar)) }
        )

        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(
                onClick = { month = month.minusMonths(1) },
                enabled = !loading
            ) {
                Icon(
                    Icons.AutoMirrored.Filled.KeyboardArrowLeft,
                    contentDescription = stringResource(R.string.prev_month)
                )
            }
            Text(
                monthTitle,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold
            )
            IconButton(
                onClick = { month = month.plusMonths(1) },
                enabled = !loading
            ) {
                Icon(
                    Icons.AutoMirrored.Filled.KeyboardArrowRight,
                    contentDescription = stringResource(R.string.next_month)
                )
            }
        }

        when {
            loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = CqGreen)
            }
            error != null -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(error!!, color = MaterialTheme.colorScheme.error)
            }
            labs.isEmpty() -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(
                    stringResource(R.string.no_labs_month),
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            else -> LazyColumn(
                Modifier.fillMaxSize().padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                contentPadding = PaddingValues(bottom = 24.dp)
            ) {
                items(labs, key = { it.id }) { lab ->
                    LabMonthRow(lab = lab, onClick = {
                        if (lab.playable || lab.state == "solved") onLabClick(lab.id)
                    })
                }
            }
        }
    }
}

@Composable
private fun LabMonthRow(lab: LabSummary, onClick: () -> Unit) {
    val clickable = lab.playable || lab.state == "solved"
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .then(if (clickable) Modifier.clickable(onClick = onClick) else Modifier),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f)
        )
    ) {
        Row(
            Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Surface(
                shape = MaterialTheme.shapes.small,
                color = CqGreen.copy(alpha = 0.15f),
                modifier = Modifier.size(40.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(
                        "${lab.dayOfMonth}",
                        fontWeight = FontWeight.Bold,
                        color = CqGreen
                    )
                }
            }
            Column(Modifier.weight(1f)) {
                Text(lab.title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
                Text(
                    "${lab.category} · ${lab.difficulty} · ${lab.xp} XP",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            StateIcon(lab.state)
        }
    }
}

@Composable
private fun StateIcon(state: String) {
    when (state.lowercase()) {
        "solved" -> Icon(Icons.Filled.CheckCircle, contentDescription = stringResource(R.string.lab_state_solved), tint = CqGreen)
        "locked" -> Icon(Icons.Filled.Lock, contentDescription = stringResource(R.string.lab_state_locked), tint = MaterialTheme.colorScheme.onSurfaceVariant)
        "missed" -> Icon(Icons.Outlined.Circle, contentDescription = stringResource(R.string.lab_state_missed), tint = MaterialTheme.colorScheme.error)
        else -> Icon(Icons.Outlined.Circle, contentDescription = stringResource(R.string.lab_state_available), tint = CqGreen)
    }
}

package com.horizons237.cyberquest365.ui.screens.home

import android.os.SystemClock
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import java.time.Instant
import java.util.Locale

data class CountdownParts(
    val days: Long,
    val hours: Long,
    val minutes: Long,
    val seconds: Long,
)

fun splitCountdownMs(ms: Long): CountdownParts {
    val safeMs = ms.coerceAtLeast(0L)
    val totalSec = safeMs / 1000L
    return CountdownParts(
        days = totalSec / 86_400L,
        hours = (totalSec % 86_400L) / 3_600L,
        minutes = (totalSec % 3_600L) / 60L,
        seconds = totalSec % 60L,
    )
}

private fun parseIsoToEpochMs(iso: String?): Long? {
    if (iso.isNullOrBlank()) return null
    return runCatching { Instant.parse(iso).toEpochMilli() }.getOrNull()
}

@Composable
fun rememberServerCountdownMs(
    targetIso: String?,
    serverNowIso: String? = null,
): Long {
    val targetEpochMs = remember(targetIso) { parseIsoToEpochMs(targetIso) }
    val serverNowMs = remember(serverNowIso) { parseIsoToEpochMs(serverNowIso) }
    val syncElapsedMs = remember(targetIso, serverNowIso) { SystemClock.elapsedRealtime() }

    val serverOffsetMs = remember(serverNowMs, syncElapsedMs) {
        if (serverNowMs != null) serverNowMs - System.currentTimeMillis() else 0L
    }

    var remainingMs by remember(targetEpochMs, serverOffsetMs, syncElapsedMs) {
        val initial = if (targetEpochMs == null) {
            0L
        } else {
            (targetEpochMs - (System.currentTimeMillis() + serverOffsetMs)).coerceAtLeast(0L)
        }
        mutableLongStateOf(initial)
    }

    LaunchedEffect(targetEpochMs, serverOffsetMs, syncElapsedMs) {
        if (targetEpochMs == null) {
            remainingMs = 0L
            return@LaunchedEffect
        }
        while (true) {
            val nowEstimatedMs = System.currentTimeMillis() + serverOffsetMs
            val nextRemaining = (targetEpochMs - nowEstimatedMs).coerceAtLeast(0L)
            remainingMs = nextRemaining
            if (nextRemaining == 0L) break
            val elapsedSinceSync = (SystemClock.elapsedRealtime() - syncElapsedMs).coerceAtLeast(0L)
            val sleepMs = 1_000L - (elapsedSinceSync % 1_000L)
            delay(if (sleepMs == 0L) 1_000L else sleepMs)
        }
    }

    return remainingMs
}

@Composable
fun CountdownBox(
    label: String,
    targetIso: String,
    note: String,
    modifier: Modifier = Modifier,
    serverNowIso: String? = null,
    onDone: (() -> Unit)? = null,
) {
    val remainingMs = rememberServerCountdownMs(
        targetIso = targetIso,
        serverNowIso = serverNowIso,
    )
    var firedForTarget by remember(targetIso) { mutableLongStateOf(0L) }

    LaunchedEffect(targetIso, remainingMs) {
        if (remainingMs == 0L && firedForTarget == 0L && parseIsoToEpochMs(targetIso) != null) {
            firedForTarget = 1L
            onDone?.invoke()
        }
    }

    val parts = splitCountdownMs(remainingMs)
    val hms = String.format(
        Locale.US,
        "%02d:%02d:%02d",
        parts.hours,
        parts.minutes,
        parts.seconds,
    )
    val formatted = if (parts.days > 0L) "${parts.days}d $hms" else hms

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                text = label.uppercase(Locale.ROOT),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = formatted,
                style = MaterialTheme.typography.headlineMedium.copy(
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.SemiBold,
                    fontFeatureSettings = "tnum",
                ),
                color = MaterialTheme.colorScheme.onSurface,
            )
            Text(
                text = note,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

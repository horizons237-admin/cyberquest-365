package com.horizons237.cyberquest365.ui.screens.lab

import com.horizons237.cyberquest365.BuildConfig
import androidx.compose.ui.res.stringResource
import com.horizons237.cyberquest365.R
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.data.model.Lab
import com.horizons237.cyberquest365.ui.theme.CqGreen
import kotlinx.coroutines.launch
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LabDetailScreen(labId: String, onBack: () -> Unit) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    val scope = rememberCoroutineScope()

    var lab by remember { mutableStateOf<Lab?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var flag by remember { mutableStateOf("") }
    var submitMsg by remember { mutableStateOf<String?>(null) }
    var submitOk by remember { mutableStateOf(false) }
    var submitting by remember { mutableStateOf(false) }
    var hints by remember { mutableStateOf<List<String>>(emptyList()) }

    LaunchedEffect(labId) {
        loading = true
        app.labRepository.getLab(labId).fold(
            onSuccess = { lab = it; loading = false },
            onFailure = { error = it.message; loading = false }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(lab?.title ?: stringResource(R.string.quest)) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(R.string.back))
                    }
                }
            )
        }
    ) { padding ->
        if (loading) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = CqGreen)
            }
            return@Scaffold
        }
        if (error != null) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                Text(error!!, color = MaterialTheme.colorScheme.error)
            }
            return@Scaffold
        }
        val l = lab ?: return@Scaffold

        Column(
            Modifier.fillMaxSize().padding(padding).padding(16.dp).verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(stringResource(R.string.lab_meta, l.category ?: "", l.difficulty, l.xp),
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(stringResource(R.string.lab_state, l.state ?: ""), color = CqGreen, fontWeight = FontWeight.Medium)

            l.description?.let { Text(it, style = MaterialTheme.typography.bodyLarge) }
            l.content?.let {
                HorizontalDivider()
                Text(it, style = MaterialTheme.typography.bodyMedium)
            }

            if (l.state != "solved" && l.playable) {
                HorizontalDivider()
                
        val theoryText = l.theory?.takeIf { it.isNotBlank() } ?: l.content?.takeIf { it.isNotBlank() }
        if (theoryText != null) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.3f))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.theory), style = MaterialTheme.typography.titleMedium)
                    Text(theoryText, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
        val sandboxUrl = l.challenge?.sandboxUrl?.takeIf { it.isNotBlank() }
        if (sandboxUrl != null) {
            val baseUrl = BuildConfig.BASE_URL.trimEnd('/')
            val resolvedUrl = if (sandboxUrl.startsWith("http")) sandboxUrl else baseUrl + sandboxUrl
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.3f))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.sandbox), style = MaterialTheme.typography.titleMedium)
                    Text(
                        stringResource(R.string.sandbox_desc),
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedButton(
                        onClick = {
                            try {
                                CustomTabsIntent.Builder().build().launchUrl(context, Uri.parse(resolvedUrl))
                            } catch (_: Exception) {
                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(resolvedUrl)))
                            }
                        }
                    ) {
                        Text(stringResource(R.string.open_sandbox))
                    }
                }
            }
        }

        Text(stringResource(R.string.submit_flag), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                OutlinedTextField(
                    value = flag, onValueChange = { flag = it },
                    label = { Text(l.flagFormat ?: "CQ365{...}") },
                    singleLine = true, modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        submitting = true; submitMsg = null
                        scope.launch {
                            app.labRepository.submitFlag(labId, flag.trim()).fold(
                                onSuccess = { r ->
                                    val ok = r.correct || r.success
                                    submitOk = ok
                                    submitMsg = if (ok) context.getString(R.string.flag_correct, r.xpEarned ?: 0) else (r.message ?: context.getString(R.string.flag_incorrect))
                                    if (ok) {
                                        app.labRepository.getLab(labId).onSuccess { lab = it }
                                    }
                                },
                                onFailure = { submitMsg = it.message; submitOk = false }
                            )
                            submitting = false
                        }
                    },
                    enabled = !submitting && flag.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = CqGreen),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (submitting) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                    else Text(stringResource(R.string.validate))
                }
                submitMsg?.let { msg -> Text(msg, color = if (submitOk) CqGreen else MaterialTheme.colorScheme.error) }

                TextButton(onClick = {
                    scope.launch {
                        app.labRepository.getHints(labId).onSuccess { hints = it.hints }
                    }
                }) { Text(stringResource(R.string.request_hint)) }
                hints.forEachIndexed { i, h -> Text(stringResource(R.string.hint_n, i + 1, h), style = MaterialTheme.typography.bodyMedium) }
            }
        }
    }
}

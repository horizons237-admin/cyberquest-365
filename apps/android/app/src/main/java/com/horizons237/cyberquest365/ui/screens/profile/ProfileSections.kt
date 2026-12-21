package com.horizons237.cyberquest365.ui.screens.profile

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import com.horizons237.cyberquest365.ui.theme.ThemeMode
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.horizons237.cyberquest365.data.model.FriendEntry
import com.horizons237.cyberquest365.data.model.Grade

private val PSEUDO_REGEX = Regex("^[A-Za-z0-9._-]{3,20}$")

@Composable
fun GradesCard(
    grades: List<Grade>,
    currentXp: Int,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Grades", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            grades.forEach { g ->
                val unlocked = currentXp >= g.minXp
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = g.labelKey.ifBlank { g.id },
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = if (unlocked) FontWeight.SemiBold else FontWeight.Normal,
                        )
                        if (g.month in 1..12) {
                            Text(
                                text = "Mois ${g.month}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                    Text(
                        text = if (g.maxXp > g.minXp) "${g.minXp} - ${g.maxXp} XP" else "${g.minXp}+ XP",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Text(
                text = "Phase de test — le classement démarre le 1er janvier à 0 XP.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
fun FriendsCard(
    pseudo: String,
    inviteInput: String,
    onInviteInputChange: (String) -> Unit,
    onInviteClick: () -> Unit,
    friends: List<FriendEntry>,
    incoming: List<FriendEntry>,
    onAccept: (String) -> Unit,
    onRemove: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val clipboard = LocalClipboardManager.current
    val inviteUrl = "https://cyberquest365.horizons237.info/add/$pseudo"

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Amis", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = inviteInput,
                    onValueChange = onInviteInputChange,
                    modifier = Modifier.weight(1f),
                    singleLine = true,
                    label = { Text("Pseudo de ton ami") },
                )
                Button(onClick = onInviteClick, enabled = inviteInput.isNotBlank()) {
                    Text("Inviter")
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = inviteUrl,
                    modifier = Modifier.weight(1f),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                OutlinedButton(onClick = { clipboard.setText(AnnotatedString(inviteUrl)) }) {
                    Text("Copier mon lien")
                }
            }
            incoming.forEach { req ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("@${req.pseudo} (en attente)")
                    Button(onClick = { onAccept(req.friendshipId) }) { Text("Accepter") }
                }
            }
            friends.forEach { f ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("@${f.pseudo} · ${f.xp} XP · ${f.solvedCount} quêtes")
                    OutlinedButton(onClick = { onRemove(f.friendshipId) }) { Text("×") }
                }
            }
        }
    }
}

@Composable
fun ProfileSettingsCard(
    pseudoInput: String,
    onPseudoChange: (String) -> Unit,
    onSavePseudo: () -> Unit,
    certificateNameInput: String,
    onCertificateNameChange: (String) -> Unit,
    onSaveCertificateName: () -> Unit,
    emailReminders: Boolean,
    onEmailRemindersChange: (Boolean) -> Unit,
    emailAddress: String,
    pushEnabled: Boolean,
    onPushToggle: (Boolean) -> Unit,
    statusMessage: String?,
    modifier: Modifier = Modifier,
),
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    onThemeModeChange: (ThemeMode) -> Unit = {},
) {
    val pseudoValid = PSEUDO_REGEX.matches(pseudoInput.trim())
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Paramètres", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text(
                    "Apparence (Jour / Nuit)",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Medium,
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ThemeMode.entries.forEach { mode ->
                        FilterChip(
                            selected = themeMode == mode,
                            onClick = { onThemeModeChange(mode) },
                            label = { Text(mode.label) },
                        )
                    }
                }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = pseudoInput,
                    onValueChange = onPseudoChange,
                    modifier = Modifier.weight(1f),
                    singleLine = true,
                    label = { Text("Pseudo public") },
                    supportingText = { Text("3 à 20 caractères : lettres, chiffres, point, _ et -.") },
                )
                Button(onClick = onSavePseudo, enabled = pseudoValid) { Text("Enregistrer") }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = certificateNameInput,
                    onValueChange = onCertificateNameChange,
                    modifier = Modifier.weight(1f),
                    singleLine = true,
                    label = { Text("Nom sur le certificat") },
                )
                Button(onClick = onSaveCertificateName) { Text("Enregistrer") }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(checked = emailReminders, onCheckedChange = onEmailRemindersChange)
                Column {
                    Text("Rappels par e-mail", fontWeight = FontWeight.Medium)
                    Text(
                        text = "Un rappel quand une nouvelle quête est débloquée, envoyé à $emailAddress.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(checked = pushEnabled, onCheckedChange = onPushToggle)
                Column {
                    Text("Notifications push", fontWeight = FontWeight.Medium)
                    Text(
                        text = "Alerte mobile à chaque nouvelle quête (00:00 UTC) via FCM.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            statusMessage?.let {
                Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
            }
        }
    }
}

@Composable
fun DeleteAccountCard(
    expectedPseudo: String,
    confirmInput: String,
    onConfirmInputChange: (String) -> Unit,
    onDeleteConfirm: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val canDelete = expectedPseudo.isNotBlank() && confirmInput == expectedPseudo
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.28f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.error.copy(alpha = 0.6f)),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(
                text = "Supprimer mon compte",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.error,
            )
            Text(
                text = "Supprime définitivement ton profil, ta progression, tes scores et ton certificat.",
                style = MaterialTheme.typography.bodySmall,
            )
            OutlinedTextField(
                value = confirmInput,
                onValueChange = onConfirmInputChange,
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
                label = { Text("Tape « $expectedPseudo » pour confirmer") },
            )
            Button(
                onClick = onDeleteConfirm,
                enabled = canDelete,
                colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
            ) {
                Text("Supprimer définitivement")
            }
        }
    }
}

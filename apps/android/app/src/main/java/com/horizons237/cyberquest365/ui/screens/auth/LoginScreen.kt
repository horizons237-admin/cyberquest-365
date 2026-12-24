package com.horizons237.cyberquest365.ui.screens.auth

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import android.content.Intent
import android.net.Uri
import com.horizons237.cyberquest365.BuildConfig
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.ui.theme.CqGreen
import kotlinx.coroutines.launch

@Composable
fun LoginScreen(onLoginSuccess: () -> Unit, onNavigateToRegister: () -> Unit) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    val scope = rememberCoroutineScope()
    val keyboard = LocalSoftwareKeyboardController.current

    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var googleEnabled by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        runCatching {
            val res = app.api.googleEnabled()
            if (res.isSuccessful) googleEnabled = res.body()?.enabled == true
        }
    }

    fun doLogin() {
        if (email.isBlank() || password.isBlank()) { errorMessage = "Email et mot de passe requis"; return }
        isLoading = true; errorMessage = null; keyboard?.hide()
        scope.launch {
            val result = app.authRepository.login(email.trim(), password)
            isLoading = false
            result.fold(onSuccess = { onLoginSuccess() }, onFailure = { errorMessage = it.message ?: "Échec de la connexion" })
        }
    }

    Column(Modifier.fillMaxSize().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text("CyberQuest 365", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold, color = CqGreen)
        Text("Un lab par jour", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(32.dp))
        OutlinedTextField(value = email, onValueChange = { email = it; errorMessage = null }, label = { Text("Email") },
            leadingIcon = { Icon(Icons.Default.Email, null) }, singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(16.dp))
        OutlinedTextField(value = password, onValueChange = { password = it; errorMessage = null }, label = { Text("Mot de passe") },
            leadingIcon = { Icon(Icons.Default.Lock, null) },
            trailingIcon = { IconButton(onClick = { passwordVisible = !passwordVisible }) {
                Icon(if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility, null)
            }},
            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
            keyboardActions = KeyboardActions(onDone = { doLogin() }),
            modifier = Modifier.fillMaxWidth())
        if (errorMessage != null) {
            Spacer(Modifier.height(12.dp))
            Text(errorMessage!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium)
        }
        Spacer(Modifier.height(24.dp))
        Button(onClick = { doLogin() }, enabled = !isLoading, modifier = Modifier.fillMaxWidth().height(52.dp),
            colors = ButtonDefaults.buttonColors(containerColor = CqGreen)) {
            if (isLoading) CircularProgressIndicator(Modifier.size(24.dp), color = MaterialTheme.colorScheme.onPrimary, strokeWidth = 2.dp)
            else Text("Se connecter", style = MaterialTheme.typography.titleMedium)
        }
        Spacer(Modifier.height(16.dp))
        TextButton(onClick = onNavigateToRegister) { Text("Pas encore de compte ? S'inscrire") }
        if (googleEnabled) {
            Spacer(Modifier.height(12.dp))
            OutlinedButton(
                onClick = {
                    val url = "${BuildConfig.BASE_URL.trimEnd('/')}/api/auth/google?client=mobile"
                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                },
                enabled = !isLoading,
                modifier = Modifier.fillMaxWidth().height(48.dp)
            ) {
                Text("Continuer avec Google")
            }
        }
    }
}

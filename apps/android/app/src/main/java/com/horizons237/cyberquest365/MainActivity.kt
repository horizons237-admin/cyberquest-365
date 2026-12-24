package com.horizons237.cyberquest365

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import com.horizons237.cyberquest365.ui.navigation.AppNavGraph
import com.horizons237.cyberquest365.ui.navigation.extractLabId
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.remember
import com.horizons237.cyberquest365.ui.theme.ThemeMode
import com.horizons237.cyberquest365.ui.theme.ThemePreferences
import com.horizons237.cyberquest365.ui.theme.CyberQuestTheme

class MainActivity : ComponentActivity() {

    private var deepLinkLabId by mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        handleAuthDeepLink(intent)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        deepLinkLabId = intent.extractLabId()

        setContent {
            var themeMode by remember { mutableStateOf(ThemePreferences.load(this@MainActivity)) }
            val darkTheme = when (themeMode) {
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
                ThemeMode.LIGHT -> false
                ThemeMode.DARK -> true
            }
            CyberQuestTheme(darkTheme = darkTheme) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    AppNavGraph(
                        deepLinkLabId = deepLinkLabId,
                        themeMode = themeMode,
                        onThemeModeChange = { mode ->
                            ThemePreferences.save(this@MainActivity, mode)
                            themeMode = mode
                        },
                    )
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        handleAuthDeepLink(intent)
        super.onNewIntent(intent)
        setIntent(intent)
        deepLinkLabId = intent.extractLabId()
    }

    private fun handleAuthDeepLink(intent: android.content.Intent?) {
        val uri = intent?.data ?: return
        if (uri.scheme == "cyberquest" && uri.host == "auth") {
            val token = uri.getQueryParameter("token")
            if (!token.isNullOrBlank()) {
                val app = applicationContext as CyberQuestApp
                lifecycleScope.launch {
                    app.tokenRepository.saveSession(accessToken = token, username = "", userId = "")
                    // Recompose navigation with logged-in start destination
                    recreate()
                }
            }
        }
    }
}

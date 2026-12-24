package com.horizons237.cyberquest365

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.lifecycleScope
import com.horizons237.cyberquest365.ui.navigation.AppNavGraph
import com.horizons237.cyberquest365.ui.navigation.extractLabId
import com.horizons237.cyberquest365.ui.theme.CyberQuestTheme
import com.horizons237.cyberquest365.ui.theme.ThemeMode
import com.horizons237.cyberquest365.ui.theme.ThemePreferences
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private var deepLinkLabId by mutableStateOf<String?>(null)
    /** Bumped after Google OAuth deep link so NavGraph re-reads session (no Activity recreate). */
    private var sessionEpoch by mutableIntStateOf(0)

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
                        sessionEpoch = sessionEpoch,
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
        super.onNewIntent(intent)
        setIntent(intent)
        handleAuthDeepLink(intent)
        deepLinkLabId = intent.extractLabId()
    }

    private fun handleAuthDeepLink(intent: Intent?) {
        val uri = intent?.data ?: return
        if (uri.scheme != "cyberquest" || uri.host != "auth") return
        val token = uri.getQueryParameter("token")
        // Consume URI immediately — avoids recreate/onCreate loop (UI "vibration")
        intent.data = null
        if (token.isNullOrBlank()) return
        val app = applicationContext as CyberQuestApp
        lifecycleScope.launch {
            app.tokenRepository.saveSession(accessToken = token, username = "", userId = "")
            sessionEpoch++
        }
    }
}

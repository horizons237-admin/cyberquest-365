package com.horizons237.cyberquest365

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import com.horizons237.cyberquest365.ui.theme.CyberQuestTheme
import com.horizons237.cyberquest365.ui.theme.ThemeMode
import com.horizons237.cyberquest365.ui.theme.ThemePreferences
import androidx.compose.foundation.isSystemInDarkTheme

import android.app.Application
import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.api.NetworkModule
import com.horizons237.cyberquest365.data.repository.AuthRepository
import com.horizons237.cyberquest365.data.repository.FcmRepository
import com.horizons237.cyberquest365.data.repository.LabRepository
import com.horizons237.cyberquest365.data.repository.LeaderboardRepository
import com.horizons237.cyberquest365.data.repository.TokenRepository
import com.horizons237.cyberquest365.notifications.NotificationChannels

class CyberQuestApp : Application() {

    lateinit var tokenRepository: TokenRepository
        private set
    lateinit var authRepository: AuthRepository
        private set
    lateinit var labRepository: LabRepository
        private set
    lateinit var leaderboardRepository: LeaderboardRepository
        private set
    lateinit var fcmRepository: FcmRepository
    lateinit var api: ApiService
        private set

    override fun onCreate() {
        super.onCreate()
        NotificationChannels.createAll(this)

        tokenRepository = TokenRepository(this)
        val createdApi = NetworkModule.createApiService(tokenRepository)
        api = createdApi
        val api = createdApi
        fcmRepository = FcmRepository(api, tokenRepository)
        authRepository = AuthRepository(api, tokenRepository, fcmRepository)
        labRepository = LabRepository(api)
        leaderboardRepository = LeaderboardRepository(api)
    }
}

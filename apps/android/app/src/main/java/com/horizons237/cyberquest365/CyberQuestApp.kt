package com.horizons237.cyberquest365

import android.app.Application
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
        private set

    override fun onCreate() {
        super.onCreate()
        NotificationChannels.createAll(this)

        tokenRepository = TokenRepository(this)
        val api = NetworkModule.createApiService(tokenRepository)
        fcmRepository = FcmRepository(api, tokenRepository)
        authRepository = AuthRepository(api, tokenRepository, fcmRepository)
        labRepository = LabRepository(api)
        leaderboardRepository = LeaderboardRepository(api)
    }
}

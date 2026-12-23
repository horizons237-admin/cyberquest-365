package com.horizons237.cyberquest365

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
        val createdApi = NetworkModule.createApiService(this, tokenRepository)
        api = createdApi
        fcmRepository = FcmRepository(createdApi, tokenRepository)
        authRepository = AuthRepository(createdApi, tokenRepository, fcmRepository)
        labRepository = LabRepository(createdApi)
        leaderboardRepository = LeaderboardRepository(createdApi)
    }
}

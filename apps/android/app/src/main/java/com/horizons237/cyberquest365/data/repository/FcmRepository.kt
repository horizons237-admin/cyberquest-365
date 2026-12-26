package com.horizons237.cyberquest365.data.repository

import android.util.Log
import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.FcmTokenRequest

class FcmRepository(
    private val api: ApiService,
    private val tokenRepo: TokenRepository
) : FcmRegistrar {
    override suspend fun registerToken(token: String?) {
        val fcmToken = token ?: tokenRepo.getFcmToken() ?: return
        if (!tokenRepo.isLoggedIn()) {
            Log.d(TAG, "Skip FCM register — not logged in")
            return
        }
        try {
            val response = api.registerFcmToken(FcmTokenRequest(token = fcmToken))
            if (response.isSuccessful) {
                Log.d(TAG, "FCM token registered with backend")
            } else {
                Log.w(TAG, "FCM register HTTP ${response.code()}")
            }
        } catch (e: Exception) {
            Log.w(TAG, "FCM register failed: ${e.message}")
        }
    }

    override suspend fun unregisterToken() {
        if (!tokenRepo.isLoggedIn()) return
        try {
            api.unregisterFcmToken()
        } catch (e: Exception) {
            Log.w(TAG, "FCM unregister failed: ${e.message}")
        }
    }

    companion object {
        private const val TAG = "CQ-FCM"
    }
}

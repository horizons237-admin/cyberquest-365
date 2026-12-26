package com.horizons237.cyberquest365.data.repository

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * Session / token storage backed by EncryptedSharedPreferences (AES-256 + MasterKey).
 */
class TokenRepository(context: Context) : SessionStore {

    companion object {
        private const val PREFS_FILE = "cq_secure_prefs"
        private const val KEY_ACCESS_TOKEN = "access_token"
        private const val KEY_USERNAME = "username"
        private const val KEY_USER_ID = "user_id"
        private const val KEY_FCM_TOKEN = "fcm_token"
    }

    private val mutex = Mutex()

    private val prefs: SharedPreferences = run {
        val masterKey = MasterKey.Builder(context.applicationContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            context.applicationContext,
            PREFS_FILE,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    }

    private val _accessToken = MutableStateFlow(prefs.getString(KEY_ACCESS_TOKEN, null))
    private val _username = MutableStateFlow(prefs.getString(KEY_USERNAME, null))
    private val _fcmToken = MutableStateFlow(prefs.getString(KEY_FCM_TOKEN, null))

    val accessToken: Flow<String?> = _accessToken.asStateFlow()
    val username: Flow<String?> = _username.asStateFlow()
    val fcmToken: Flow<String?> = _fcmToken.asStateFlow()

    override suspend fun saveSession(accessToken: String, username: String, userId: String) {
        mutex.withLock {
            prefs.edit()
                .putString(KEY_ACCESS_TOKEN, accessToken)
                .putString(KEY_USERNAME, username)
                .putString(KEY_USER_ID, userId)
                .apply()
            _accessToken.value = accessToken
            _username.value = username
        }
    }

    /** Rotate access token only (used after /api/auth/refresh). */
    suspend fun updateAccessToken(accessToken: String) {
        mutex.withLock {
            prefs.edit().putString(KEY_ACCESS_TOKEN, accessToken).apply()
            _accessToken.value = accessToken
        }
    }

    suspend fun saveFcmToken(token: String) {
        mutex.withLock {
            prefs.edit().putString(KEY_FCM_TOKEN, token).apply()
            _fcmToken.value = token
        }
    }

    suspend fun getFcmToken(): String? {
        return mutex.withLock {
            prefs.getString(KEY_FCM_TOKEN, null)
        }
    }

    override suspend fun clearSession() {
        mutex.withLock {
            val fcm = prefs.getString(KEY_FCM_TOKEN, null)
            prefs.edit().clear().apply()
            if (fcm != null) {
                prefs.edit().putString(KEY_FCM_TOKEN, fcm).apply()
            }
            _accessToken.value = null
            _username.value = null
            _fcmToken.value = fcm
        }
    }

    fun getAccessTokenSync(): String? = prefs.getString(KEY_ACCESS_TOKEN, null)

    fun getUsernameSync(): String? = prefs.getString(KEY_USERNAME, null)

    fun getUserIdSync(): String? = prefs.getString(KEY_USER_ID, null)

    override suspend fun isLoggedIn(): Boolean = !getAccessTokenSync().isNullOrBlank()
}

package com.horizons237.cyberquest365.data.repository

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.runBlocking

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "cq_prefs")

class TokenRepository(private val context: Context) {

    companion object {
        private val KEY_ACCESS_TOKEN = stringPreferencesKey("access_token")
        private val KEY_USERNAME = stringPreferencesKey("username")
        private val KEY_USER_ID = stringPreferencesKey("user_id")
        private val KEY_FCM_TOKEN = stringPreferencesKey("fcm_token")
    }

    val accessToken: Flow<String?> = context.dataStore.data.map { it[KEY_ACCESS_TOKEN] }
    val username: Flow<String?> = context.dataStore.data.map { it[KEY_USERNAME] }
    val fcmToken: Flow<String?> = context.dataStore.data.map { it[KEY_FCM_TOKEN] }

    suspend fun saveSession(accessToken: String, username: String, userId: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_ACCESS_TOKEN] = accessToken
            prefs[KEY_USERNAME] = username
            prefs[KEY_USER_ID] = userId
        }
    }

    suspend fun saveFcmToken(token: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_FCM_TOKEN] = token
        }
    }

    suspend fun getFcmToken(): String? {
        return context.dataStore.data.map { it[KEY_FCM_TOKEN] }.first()
    }

    suspend fun clearSession() {
        context.dataStore.edit { prefs ->
            val fcm = prefs[KEY_FCM_TOKEN]
            prefs.clear()
            if (fcm != null) prefs[KEY_FCM_TOKEN] = fcm
        }
    }

    fun getAccessTokenSync(): String? = runBlocking {
        context.dataStore.data.map { it[KEY_ACCESS_TOKEN] }.first()
    }

    suspend fun isLoggedIn(): Boolean {
        return !context.dataStore.data.map { it[KEY_ACCESS_TOKEN] }.first().isNullOrBlank()
    }
}

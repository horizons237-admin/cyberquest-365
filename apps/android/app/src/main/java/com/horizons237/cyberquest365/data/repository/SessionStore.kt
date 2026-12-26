package com.horizons237.cyberquest365.data.repository

/** Session persistence boundary — implemented by [TokenRepository], faked in unit tests. */
interface SessionStore {
    suspend fun saveSession(accessToken: String, username: String, userId: String)
    suspend fun clearSession()
    suspend fun isLoggedIn(): Boolean
}

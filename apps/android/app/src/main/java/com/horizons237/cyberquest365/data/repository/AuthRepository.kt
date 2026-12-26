package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.api.NetworkModule
import com.horizons237.cyberquest365.data.model.*

class AuthRepository(
    private val api: ApiService,
    private val session: SessionStore,
    private val fcm: FcmRegistrar? = null,
    private val clearCookies: () -> Unit = { NetworkModule.clearCookies() },
) {
    suspend fun login(email: String, password: String): Result<User> {
        return try {
            val response = api.login(LoginRequest(email, password))
            if (response.isSuccessful) {
                val body = response.body()
                val token = body?.accessToken
                val user = body?.user
                if (token != null && user != null) {
                    session.saveSession(token, user.username, user.id)
                    fcm?.registerToken()
                    Result.success(user)
                } else {
                    Result.failure(Exception(body?.error ?: body?.message ?: "Login failed"))
                }
            } else {
                Result.failure(Exception("HTTP ${response.code()}: ${response.message()}"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun register(email: String, username: String, password: String): Result<User> {
        return try {
            val response = api.register(RegisterRequest(email, username, password))
            if (response.isSuccessful) {
                val body = response.body()
                val token = body?.accessToken
                val user = body?.user
                if (token != null && user != null) {
                    session.saveSession(token, user.username, user.id)
                    fcm?.registerToken()
                    Result.success(user)
                } else {
                    Result.failure(Exception(body?.error ?: body?.message ?: "Register failed"))
                }
            } else {
                Result.failure(Exception("HTTP ${response.code()}: ${response.message()}"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun logout() {
        try {
            fcm?.unregisterToken()
        } catch (_: Exception) {
        }
        try {
            api.logout()
        } catch (_: Exception) {
        }
        session.clearSession()
        clearCookies()
    }

    suspend fun clearLocalSession() {
        session.clearSession()
        clearCookies()
    }

    suspend fun me(): Result<MeResponse> {
        return try {
            val response = api.me()
            if (response.isSuccessful && response.body() != null) {
                Result.success(response.body()!!)
            } else {
                Result.failure(Exception("Not authenticated"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}

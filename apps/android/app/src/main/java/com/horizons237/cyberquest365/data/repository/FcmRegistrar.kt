package com.horizons237.cyberquest365.data.repository

/** Push token registration boundary — implemented by [FcmRepository]. */
interface FcmRegistrar {
    suspend fun registerToken(token: String? = null)
    suspend fun unregisterToken()
}

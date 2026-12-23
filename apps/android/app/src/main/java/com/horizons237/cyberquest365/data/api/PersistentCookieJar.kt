package com.horizons237.cyberquest365.data.api

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import java.util.concurrent.ConcurrentHashMap

/**
 * CookieJar with encrypted persistence of the auth refresh cookie so
 * /api/auth/refresh works across process restarts without leaving the
 * refresh token in cleartext SharedPreferences.
 */
class PersistentCookieJar(context: Context) : CookieJar {

    private val prefs: SharedPreferences = run {
        val appCtx = context.applicationContext
        val masterKey = MasterKey.Builder(appCtx)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            appCtx,
            PREFS_FILE,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    }

    private val store = ConcurrentHashMap<String, MutableList<Cookie>>()

    init {
        // Restore refreshToken if present
        val raw = prefs.getString(KEY_REFRESH, null)
        val host = prefs.getString(KEY_HOST, null)
        if (!raw.isNullOrBlank() && !host.isNullOrBlank()) {
            val parts = raw.split("|")
            if (parts.size >= 4) {
                val cookie = Cookie.Builder()
                    .name(parts[0])
                    .value(parts[1])
                    .domain(parts[2])
                    .path(parts[3])
                    .httpOnly()
                    .secure()
                    .build()
                store[host] = mutableListOf(cookie)
            }
        }
        // Drop legacy cleartext cookie prefs if they exist
        try {
            context.applicationContext
                .getSharedPreferences("cq_cookies", Context.MODE_PRIVATE)
                .edit()
                .clear()
                .apply()
        } catch (_: Exception) {
        }
    }

    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        val host = url.host
        val list = store.getOrPut(host) { mutableListOf() }
        for (c in cookies) {
            list.removeAll { it.name == c.name && it.path == c.path }
            if (c.expiresAt > System.currentTimeMillis()) {
                list.add(c)
            }
            if (c.name == "refreshToken") {
                prefs.edit()
                    .putString(KEY_REFRESH, "${c.name}|${c.value}|${c.domain}|${c.path}")
                    .putString(KEY_HOST, host)
                    .apply()
            }
        }
    }

    override fun loadForRequest(url: HttpUrl): List<Cookie> {
        val host = url.host
        val list = store[host] ?: return emptyList()
        val now = System.currentTimeMillis()
        return list.filter {
            it.expiresAt > now && (url.encodedPath.startsWith(it.path) || it.path == "/")
        }
    }

    fun clear() {
        store.clear()
        prefs.edit().remove(KEY_REFRESH).remove(KEY_HOST).apply()
    }

    companion object {
        private const val PREFS_FILE = "cq_secure_cookies"
        private const val KEY_REFRESH = "refresh_cookie"
        private const val KEY_HOST = "refresh_host"
    }
}

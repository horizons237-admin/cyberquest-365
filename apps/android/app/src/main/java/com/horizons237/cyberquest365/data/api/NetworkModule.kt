package com.horizons237.cyberquest365.data.api

import android.content.Context
import com.google.gson.Gson
import com.google.gson.GsonBuilder
import com.google.gson.JsonDeserializationContext
import com.google.gson.JsonDeserializer
import com.google.gson.JsonElement
import com.horizons237.cyberquest365.BuildConfig
import com.horizons237.cyberquest365.data.model.AuthResponse
import com.horizons237.cyberquest365.data.repository.TokenRepository
import okhttp3.Authenticator
import okhttp3.CertificatePinner
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.lang.reflect.Type
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

object NetworkModule {

    @Volatile
    private var cookieJar: PersistentCookieJar? = null

    fun clearCookies() {
        cookieJar?.clear()
    }

    /**
     * Optional SPKI pins for prod host. Leave empty until pins are generated:
     *   openssl s_client -servername cyberquest365.horizons237.info -connect cyberquest365.horizons237.info:443 </dev/null 2>/dev/null \
     *     | openssl x509 -pubkey -noout \
     *     | openssl pkey -pubin -outform der \
     *     | openssl dgst -sha256 -binary \
     *     | openssl enc -base64
     * When non-empty, CertificatePinner is attached to release traffic only.
     */
    private val PROD_PINS: List<String> = emptyList() // e.g. "sha256/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="

    private fun maybeCertificatePinner(): CertificatePinner? {
        if (PROD_PINS.isEmpty() || BuildConfig.DEBUG) return null
        val b = CertificatePinner.Builder()
        for (pin in PROD_PINS) {
            b.add("cyberquest365.horizons237.info", pin)
        }
        return b.build()
    }

    fun createApiService(context: Context, tokenRepository: TokenRepository): ApiService {
        val jar = PersistentCookieJar(context.applicationContext)
        cookieJar = jar

        val refreshing = AtomicBoolean(false)

        val authInterceptor = Interceptor { chain ->
            val original = chain.request()
            val token = tokenRepository.getAccessTokenSync()
            val request = if (!token.isNullOrBlank()) {
                original.newBuilder()
                    .header("Authorization", "Bearer $token")
                    .header("Accept", "application/json")
                    .build()
            } else {
                original.newBuilder()
                    .header("Accept", "application/json")
                    .build()
            }
            chain.proceed(request)
        }

        // Bare client for refresh (no authenticator → no retry loop)
        val refreshClient = OkHttpClient.Builder()
            .cookieJar(jar)
            .connectTimeout(20, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .build()

        val authenticator = Authenticator { _: Route?, response: Response ->
            if (responseCount(response) >= 2) return@Authenticator null

            val path = response.request.url.encodedPath
            val isAuthEndpoint = path.endsWith("/api/auth/login") ||
                path.endsWith("/api/auth/register") ||
                path.endsWith("/api/auth/refresh") ||
                path.endsWith("/api/auth/logout")
            if (isAuthEndpoint) return@Authenticator null

            if (!refreshing.compareAndSet(false, true)) return@Authenticator null

            try {
                val base = BuildConfig.BASE_URL.trimEnd('/')
                val refreshReq = Request.Builder()
                    .url("$base/api/auth/refresh")
                    .post(okhttp3.RequestBody.create(null, ByteArray(0)))
                    .header("Accept", "application/json")
                    .build()
                refreshClient.newCall(refreshReq).execute().use { refreshResp ->
                    if (!refreshResp.isSuccessful) {
                        failSession(tokenRepository)
                        return@Authenticator null
                    }
                    val bodyStr = refreshResp.body?.string().orEmpty()
                    val newToken = try {
                        Gson().fromJson(bodyStr, AuthResponse::class.java)?.accessToken
                    } catch (_: Exception) {
                        null
                    }
                    if (newToken.isNullOrBlank()) {
                        failSession(tokenRepository)
                        return@Authenticator null
                    }
                    kotlinx.coroutines.runBlocking {
                        tokenRepository.updateAccessToken(newToken)
                    }
                    response.request.newBuilder()
                        .header("Authorization", "Bearer $newToken")
                        .build()
                }
            } catch (_: Exception) {
                failSession(tokenRepository)
                null
            } finally {
                refreshing.set(false)
            }
        }

        val logging = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG)
                HttpLoggingInterceptor.Level.BODY
            else
                HttpLoggingInterceptor.Level.NONE
        }

        val clientBuilder = OkHttpClient.Builder()
            .cookieJar(jar)
            .addInterceptor(authInterceptor)
            .authenticator(authenticator)
            .addInterceptor(logging)
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
        maybeCertificatePinner()?.let { clientBuilder.certificatePinner(it) }
        val client = clientBuilder.build()

        return Retrofit.Builder()
            .baseUrl(BuildConfig.BASE_URL)
            .client(client)
            .addConverterFactory(
                GsonConverterFactory.create(
                    GsonBuilder()
                        .registerTypeAdapter(String::class.java, GradeLenientStringDeserializer())
                        .create()
                )
            )
            .build()
            .create(ApiService::class.java)
    }

    private fun failSession(tokenRepository: TokenRepository) {
        kotlinx.coroutines.runBlocking { tokenRepository.clearSession() }
        clearCookies()
        SessionExpiredBus.notifyExpired()
    }

    private fun responseCount(response: Response): Int {
        var result = 1
        var prior = response.priorResponse
        while (prior != null) {
            result++
            prior = prior.priorResponse
        }
        return result
    }
}

private class GradeLenientStringDeserializer : JsonDeserializer<String> {
    override fun deserialize(
        json: JsonElement?,
        typeOfT: Type?,
        context: JsonDeserializationContext?
    ): String? {
        if (json == null || json.isJsonNull) return null
        if (json.isJsonPrimitive) return json.asString
        if (json.isJsonObject) {
            val obj = json.asJsonObject
            for (key in listOf("id", "labelKey", "label", "name", "code")) {
                val el = obj.get(key)
                if (el != null && el.isJsonPrimitive) {
                    return el.asString
                }
            }
            return obj.toString()
        }
        return json.toString()
    }
}

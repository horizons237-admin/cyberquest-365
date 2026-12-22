package com.horizons237.cyberquest365.data.api

import com.horizons237.cyberquest365.BuildConfig
import com.horizons237.cyberquest365.data.repository.TokenRepository
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import com.google.gson.GsonBuilder
import com.google.gson.JsonDeserializationContext
import com.google.gson.JsonDeserializer
import com.google.gson.JsonElement
import java.lang.reflect.Type

import java.util.concurrent.TimeUnit

object NetworkModule {

    fun createApiService(tokenRepository: TokenRepository): ApiService {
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
            val response = chain.proceed(request)
            val path = original.url.encodedPath
            val isAuthEndpoint = path.endsWith("/api/auth/login") ||
                path.endsWith("/api/auth/register") ||
                path.endsWith("/api/auth/refresh") ||
                path.endsWith("/api/auth/logout")
            if (response.code == 401 && !isAuthEndpoint) {
                kotlinx.coroutines.runBlocking {
                    tokenRepository.clearSession()
                }
                SessionExpiredBus.notifyExpired()
            }
            response
        }

        val logging = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG)
                HttpLoggingInterceptor.Level.BODY
            else
                HttpLoggingInterceptor.Level.NONE
        }

        val client = OkHttpClient.Builder()
            .addInterceptor(authInterceptor)
            .addInterceptor(logging)
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()

        return Retrofit.Builder()
            .baseUrl(BuildConfig.BASE_URL)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create(
                GsonBuilder()
                    .registerTypeAdapter(String::class.java, GradeLenientStringDeserializer())
                    .create()
            ))
            .build()
            .create(ApiService::class.java)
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

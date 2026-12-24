package com.horizons237.cyberquest365.data.api

import retrofit2.http.PATCH
import retrofit2.http.HTTP
import retrofit2.http.Path
import com.horizons237.cyberquest365.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {

    @GET("api/auth/google/enabled")
    suspend fun googleEnabled(): Response<GoogleEnabledResponse>

    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): Response<AuthResponse>

    @POST("api/auth/register")
    suspend fun register(@Body body: RegisterRequest): Response<AuthResponse>

    @POST("api/auth/logout")
    suspend fun logout(): Response<Unit>

    @POST("api/auth/refresh")
    suspend fun refresh(): Response<AuthResponse>

    @GET("api/me")
    suspend fun me(): Response<MeResponse>

    @GET("api/labs/today")
    suspend fun todayLab(@Query("lang") lang: String = "fr"): Response<TodayResponse>

    @GET("api/labs/{id}")
    suspend fun getLab(
        @Path("id") id: String,
        @Query("lang") lang: String = "fr"
    ): Response<LabDetailResponse>

    @GET("api/labs")
    suspend fun listLabs(
        @Query("month") month: Int? = null,
        @Query("lang") lang: String = "fr"
    ): Response<LabListResponse>

    @POST("api/labs/{id}/submit")
    suspend fun submitFlag(
        @Path("id") id: String,
        @Body body: SubmitFlagRequest
    ): Response<SubmitFlagResponse>

    @POST("api/labs/{id}/hints")
    suspend fun getHints(
        @Path("id") id: String,
        @Query("lang") lang: String = "fr"
    ): Response<HintResponse>

    @GET("api/leaderboard")
    suspend fun leaderboard(
        @Query("period") period: String = "all",
        @Query("limit") limit: Int = 50
    ): Response<LeaderboardResponse>

    @GET("api/grades")
    suspend fun grades(): Response<GradesResponse>

    @POST("api/me/fcm-token")
    suspend fun registerFcmToken(@Body body: FcmTokenRequest): Response<FcmTokenResponse>

    @DELETE("api/me/fcm-token")
    suspend fun unregisterFcmToken(): Response<Unit>

    @PATCH("api/me")
    suspend fun patchMe(@Body body: PatchMeRequest): Response<MeResponse>

    @HTTP(method = "DELETE", path = "api/me", hasBody = true)
    suspend fun deleteAccount(@Body body: DeleteAccountRequest): Response<Unit>

    @GET("api/grades")
    suspend fun getGrades(): Response<GradesResponse>

    @POST("api/me/certificate")
    suspend fun issueCertificate(): Response<CertificateResponse>

    @GET("api/friends")
    suspend fun getFriends(): Response<FriendsResponse>

    @POST("api/friends")
    suspend fun inviteFriend(@Body body: InviteFriendRequest): Response<Unit>

    @POST("api/friends/{id}/accept")
    suspend fun acceptFriend(@Path("id") id: String): Response<Unit>

    @DELETE("api/friends/{id}")
    suspend fun removeFriend(@Path("id") id: String): Response<Unit>
}

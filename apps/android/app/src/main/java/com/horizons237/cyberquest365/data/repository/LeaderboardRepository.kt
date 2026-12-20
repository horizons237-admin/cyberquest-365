package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.LeaderboardResponse

class LeaderboardRepository(private val api: ApiService) {
    suspend fun get(period: String = "all", limit: Int = 50): Result<LeaderboardResponse> = try {
        val response = api.leaderboard(period, limit)
        if (response.isSuccessful && response.body() != null) Result.success(response.body()!!)
        else Result.failure(Exception("Failed to load leaderboard"))
    } catch (e: Exception) { Result.failure(e) }
}

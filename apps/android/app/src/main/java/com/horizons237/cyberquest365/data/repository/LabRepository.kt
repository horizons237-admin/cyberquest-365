package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.*

class LabRepository(private val api: ApiService) {
    suspend fun today(lang: String = "fr"): Result<TodayResponse> = try {
        val response = api.todayLab(lang)
        if (response.isSuccessful && response.body() != null) Result.success(response.body()!!)
        else Result.failure(Exception("Failed to load today's lab"))
    } catch (e: Exception) { Result.failure(e) }

    suspend fun getLab(id: String, lang: String = "fr"): Result<Lab> = try {
        val response = api.getLab(id, lang)
        val lab = response.body()?.lab
        if (response.isSuccessful && lab != null) Result.success(lab)
        else Result.failure(Exception("Lab not found (HTTP ${response.code()})"))
    } catch (e: Exception) { Result.failure(e) }

    suspend fun listLabs(month: Int? = null, lang: String = "fr"): Result<LabListResponse> = try {
        val response = api.listLabs(month, lang)
        if (response.isSuccessful && response.body() != null) Result.success(response.body()!!)
        else Result.failure(Exception("Failed to load labs"))
    } catch (e: Exception) { Result.failure(e) }

    suspend fun submitFlag(labId: String, flag: String): Result<SubmitFlagResponse> = try {
        val response = api.submitFlag(labId, SubmitFlagRequest(flag))
        if (response.isSuccessful && response.body() != null) Result.success(response.body()!!)
        else Result.failure(Exception("Submit failed"))
    } catch (e: Exception) { Result.failure(e) }

    suspend fun getHints(labId: String, lang: String = "fr"): Result<HintResponse> = try {
        val response = api.getHints(labId, lang)
        if (response.isSuccessful && response.body() != null) Result.success(response.body()!!)
        else Result.failure(Exception("Hints unavailable"))
    } catch (e: Exception) { Result.failure(e) }
}

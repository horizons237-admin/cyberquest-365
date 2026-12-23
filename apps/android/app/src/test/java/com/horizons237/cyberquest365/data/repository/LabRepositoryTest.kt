package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.LabListResponse
import com.horizons237.cyberquest365.data.model.LabSummary
import kotlinx.coroutines.test.runTest
import org.junit.Assert.*
import org.junit.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.anyOrNull
import org.mockito.kotlin.eq
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever
import retrofit2.Response

class LabRepositoryTest {

    private val api: ApiService = mock()
    private val repo = LabRepository(api)

    @Test
    fun listLabs_success_returnsBody() = runTest {
        val labs = listOf(
            LabSummary(
                id = "lab-1",
                dayOfYear = 15,
                month = 1,
                dayOfMonth = 15,
                title = "XSS intro",
                category = "web",
                difficulty = 1,
                xp = 100,
                state = "available",
                playable = true
            )
        )
        whenever(api.listLabs(eq(1), eq("fr")))
            .thenReturn(Response.success(LabListResponse(labs = labs, total = 1)))

        val result = repo.listLabs(month = 1, lang = "fr")
        assertTrue(result.isSuccess)
        assertEquals(1, result.getOrNull()?.labs?.size)
        assertEquals("lab-1", result.getOrNull()?.labs?.first()?.id)
    }

    @Test
    fun listLabs_httpError_returnsFailure() = runTest {
        whenever(api.listLabs(anyOrNull(), any()))
            .thenReturn(Response.error(500, okhttp3.ResponseBody.create(null, "")))

        val result = repo.listLabs(month = 2)
        assertTrue(result.isFailure)
    }

    @Test
    fun getLab_notFound_returnsFailure() = runTest {
        whenever(api.getLab(eq("missing"), eq("fr")))
            .thenReturn(Response.error(404, okhttp3.ResponseBody.create(null, "")))

        val result = repo.getLab("missing")
        assertTrue(result.isFailure)
        assertTrue(result.exceptionOrNull()?.message?.contains("404") == true)
    }
}

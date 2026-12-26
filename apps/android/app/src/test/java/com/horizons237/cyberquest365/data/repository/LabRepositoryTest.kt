package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.HintResponse
import com.horizons237.cyberquest365.data.model.Lab
import com.horizons237.cyberquest365.data.model.LabDetailResponse
import com.horizons237.cyberquest365.data.model.LabListResponse
import com.horizons237.cyberquest365.data.model.LabSummary
import com.horizons237.cyberquest365.data.model.Season
import com.horizons237.cyberquest365.data.model.SubmitFlagRequest
import com.horizons237.cyberquest365.data.model.SubmitFlagResponse
import com.horizons237.cyberquest365.data.model.TodayResponse
import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.eq
import org.mockito.kotlin.mock
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import retrofit2.Response

class LabRepositoryTest {

    private lateinit var api: ApiService
    private lateinit var repo: LabRepository

    private val sampleLab = Lab(
        id = "2026Q022-12",
        dayOfYear = 356,
        month = 12,
        dayOfMonth = 22,
        title = "IDOR",
        category = "WEB",
        difficulty = 1,
        xp = 100,
        unlockAt = "2026-12-22T00:00:00.000Z",
        playable = true,
        state = "open",
        isToday = true,
    )

    @Before
    fun setUp() {
        api = mock()
        repo = LabRepository(api)
    }

    @Test
    fun today_success() = runTest {
        val body = TodayResponse(
            now = "2026-12-22T12:00:00Z",
            season = Season(start = "2027-01-01", resetAt = "2026-12-31", testPhase = true),
            today = sampleLab,
            next = null,
        )
        whenever(api.todayLab("fr")).thenReturn(Response.success(body))

        val result = repo.today("fr")

        assertTrue(result.isSuccess)
        assertEquals("2026Q022-12", result.getOrNull()?.today?.id)
    }

    @Test
    fun today_httpError() = runTest {
        whenever(api.todayLab(any())).thenReturn(
            Response.error(500, "err".toResponseBody("text/plain".toMediaType()))
        )
        assertTrue(repo.today().isFailure)
    }

    @Test
    fun getLab_success() = runTest {
        whenever(api.getLab("2026Q022-12", "fr")).thenReturn(
            Response.success(LabDetailResponse(lab = sampleLab))
        )

        val result = repo.getLab("2026Q022-12")

        assertTrue(result.isSuccess)
        assertEquals("IDOR", result.getOrNull()?.title)
    }

    @Test
    fun getLab_notFound() = runTest {
        whenever(api.getLab(any(), any())).thenReturn(
            Response.error(404, "{}".toResponseBody("application/json".toMediaType()))
        )
        assertTrue(repo.getLab("missing").isFailure)
    }

    @Test
    fun listLabs_success() = runTest {
        val list = LabListResponse(
            labs = listOf(
                LabSummary(
                    id = "2026Q001-12",
                    dayOfYear = 335,
                    month = 12,
                    dayOfMonth = 1,
                    title = "Recon",
                    category = "WEB",
                    difficulty = 1,
                    xp = 50,
                )
            ),
            total = 1,
        )
        whenever(api.listLabs(eq(12), eq("fr"))).thenReturn(Response.success(list))

        val result = repo.listLabs(month = 12)

        assertTrue(result.isSuccess)
        assertEquals(1, result.getOrNull()?.total)
    }

    @Test
    fun submitFlag_success() = runTest {
        whenever(api.submitFlag(eq("2026Q022-12"), any())).thenReturn(
            Response.success(SubmitFlagResponse(success = true, correct = true, score = 100, xpEarned = 120))
        )

        val result = repo.submitFlag("2026Q022-12", "CQ365{abc}")

        assertTrue(result.isSuccess)
        assertTrue(result.getOrNull()?.correct == true)
        verify(api).submitFlag("2026Q022-12", SubmitFlagRequest("CQ365{abc}"))
    }

    @Test
    fun submitFlag_httpError() = runTest {
        whenever(api.submitFlag(any(), any())).thenReturn(
            Response.error(400, "{}".toResponseBody("application/json".toMediaType()))
        )
        assertTrue(repo.submitFlag("id", "flag").isFailure)
    }

    @Test
    fun getHints_success() = runTest {
        whenever(api.getHints("2026Q022-12", "fr")).thenReturn(
            Response.success(HintResponse(hints = listOf("Look at the URL"), remaining = 1))
        )

        val result = repo.getHints("2026Q022-12")

        assertTrue(result.isSuccess)
        assertEquals(1, result.getOrNull()?.hints?.size)
    }
}

package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.LeaderboardEntry
import com.horizons237.cyberquest365.data.model.LeaderboardResponse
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

class LeaderboardRepositoryTest {

    private lateinit var api: ApiService
    private lateinit var repo: LeaderboardRepository

    @Before
    fun setUp() {
        api = mock()
        repo = LeaderboardRepository(api)
    }

    @Test
    fun get_success() = runTest {
        val body = LeaderboardResponse(
            entries = listOf(
                LeaderboardEntry(rank = 1, username = "Alice", xp = 500, solved = 12),
            ),
            period = "all",
            me = LeaderboardEntry(rank = 1, username = "Alice", xp = 500),
        )
        whenever(api.leaderboard(any(), any())).thenReturn(Response.success(body))

        val result = repo.get()

        assertTrue(result.isSuccess)
        assertEquals(1, result.getOrNull()?.entries?.size)
        assertEquals("Alice", result.getOrNull()?.me?.username)
    }

    @Test
    fun get_passesPeriodAndLimit() = runTest {
        whenever(api.leaderboard(any(), any())).thenReturn(
            Response.success(LeaderboardResponse())
        )

        repo.get(period = "month", limit = 10)

        verify(api).leaderboard(eq("month"), eq(10))
    }

    @Test
    fun get_httpError() = runTest {
        whenever(api.leaderboard(any(), any())).thenReturn(
            Response.error(503, "down".toResponseBody("text/plain".toMediaType()))
        )
        assertTrue(repo.get().isFailure)
    }
}

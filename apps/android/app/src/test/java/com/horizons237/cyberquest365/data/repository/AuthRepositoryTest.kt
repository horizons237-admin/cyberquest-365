package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.AuthResponse
import com.horizons237.cyberquest365.data.model.MeResponse
import com.horizons237.cyberquest365.data.model.User
import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.doAnswer
import org.mockito.kotlin.doReturn
import org.mockito.kotlin.doThrow
import org.mockito.kotlin.mock
import org.mockito.kotlin.stub
import org.mockito.kotlin.whenever
import retrofit2.Response

/**
 * Unit tests for [AuthRepository].
 * Avoids coVerify (not always resolved on CI) and focuses on Result mapping.
 * TokenRepository / FcmRepository are lenient mocks (inline mock-maker).
 */
class AuthRepositoryTest {

    private lateinit var api: ApiService
    private lateinit var tokenRepo: TokenRepository
    private lateinit var fcmRepo: FcmRepository
    private lateinit var repo: AuthRepository

    private val user = User(id = "u1", email = "a@b.c", username = "Alice")

    @Before
    fun setUp() {
        api = mock(lenient = true)
        tokenRepo = mock(lenient = true)
        fcmRepo = mock(lenient = true)
        repo = AuthRepository(api, tokenRepo, fcmRepo)
    }

    @Test
    fun login_success_returnsUser() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "tok", user = user))
        )

        val result = repo.login("a@b.c", "secret")

        assertTrue(result.isSuccess)
        assertEquals("Alice", result.getOrNull()?.username)
        assertEquals("u1", result.getOrNull()?.id)
    }

    @Test
    fun login_httpError_fails() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.error(401, "{}".toResponseBody("application/json".toMediaType()))
        )

        val result = repo.login("a@b.c", "bad")

        assertTrue(result.isFailure)
    }

    @Test
    fun login_emptyBody_fails() = runTest {
        whenever(api.login(any())).thenReturn(Response.success(AuthResponse()))

        val result = repo.login("a@b.c", "x")

        assertTrue(result.isFailure)
    }

    @Test
    fun login_networkException_fails() = runTest {
        whenever(api.login(any())).thenThrow(RuntimeException("timeout"))

        val result = repo.login("a@b.c", "x")

        assertTrue(result.isFailure)
        assertTrue(result.exceptionOrNull()?.message?.contains("timeout") == true)
    }

    @Test
    fun register_success_returnsUser() = runTest {
        whenever(api.register(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "t2", user = user))
        )

        val result = repo.register("a@b.c", "Alice", "secret")

        assertTrue(result.isSuccess)
        assertEquals("Alice", result.getOrNull()?.username)
    }

    @Test
    fun register_httpError_fails() = runTest {
        whenever(api.register(any())).thenReturn(
            Response.error(400, "{}".toResponseBody("application/json".toMediaType()))
        )

        assertTrue(repo.register("a@b.c", "Alice", "x").isFailure)
    }

    @Test
    fun me_success() = runTest {
        whenever(api.me()).thenReturn(Response.success(MeResponse(user = user)))

        val result = repo.me()

        assertTrue(result.isSuccess)
        assertEquals("u1", result.getOrNull()?.user?.id)
    }

    @Test
    fun me_unauthorized_fails() = runTest {
        whenever(api.me()).thenReturn(
            Response.error(401, "{}".toResponseBody("application/json".toMediaType()))
        )

        assertTrue(repo.me().isFailure)
    }

    @Test
    fun logout_doesNotThrowWhenApiFails() = runTest {
        whenever(api.logout()).thenThrow(RuntimeException("network"))

        // Must complete without throwing (session clear still attempted)
        repo.logout()
    }
}

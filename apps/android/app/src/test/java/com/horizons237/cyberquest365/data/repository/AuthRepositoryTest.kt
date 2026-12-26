package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.AuthResponse
import com.horizons237.cyberquest365.data.model.LoginRequest
import com.horizons237.cyberquest365.data.model.MeResponse
import com.horizons237.cyberquest365.data.model.RegisterRequest
import com.horizons237.cyberquest365.data.model.User
import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.anyOrNull
import org.mockito.kotlin.coVerify
import org.mockito.kotlin.mock
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import retrofit2.Response

class AuthRepositoryTest {

    private lateinit var api: ApiService
    private lateinit var tokenRepo: TokenRepository
    private lateinit var fcmRepo: FcmRepository
    private lateinit var repo: AuthRepository

    private val user = User(id = "u1", email = "a@b.c", username = "Alice")

    @Before
    fun setUp() {
        api = mock()
        tokenRepo = mock()
        fcmRepo = mock()
        repo = AuthRepository(api, tokenRepo, fcmRepo)
    }

    @Test
    fun login_success_savesSessionAndRegistersFcm() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "tok", user = user))
        )

        val result = repo.login("a@b.c", "secret")

        assertTrue(result.isSuccess)
        assertEquals("Alice", result.getOrNull()?.username)
        coVerify { tokenRepo.saveSession("tok", "Alice", "u1") }
        coVerify { fcmRepo.registerToken(anyOrNull()) }
    }

    @Test
    fun login_httpError_doesNotSaveSession() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.error(401, "{}".toResponseBody("application/json".toMediaType()))
        )

        val result = repo.login("a@b.c", "bad")

        assertTrue(result.isFailure)
        coVerify(exactly = 0) { tokenRepo.saveSession(any(), any(), any()) }
        coVerify(exactly = 0) { fcmRepo.registerToken(anyOrNull()) }
    }

    @Test
    fun login_emptyBody_fails() = runTest {
        whenever(api.login(any())).thenReturn(Response.success(AuthResponse()))

        val result = repo.login("a@b.c", "x")

        assertTrue(result.isFailure)
        coVerify(exactly = 0) { tokenRepo.saveSession(any(), any(), any()) }
    }

    @Test
    fun register_success_savesSession() = runTest {
        whenever(api.register(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "t2", user = user))
        )

        val result = repo.register("a@b.c", "Alice", "secret")

        assertTrue(result.isSuccess)
        coVerify { tokenRepo.saveSession("t2", "Alice", "u1") }
        verify(api).register(RegisterRequest("a@b.c", "Alice", "secret"))
    }

    @Test
    fun me_success() = runTest {
        val me = MeResponse(user = user)
        whenever(api.me()).thenReturn(Response.success(me))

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
    fun logout_clearsSessionEvenIfApiFails() = runTest {
        whenever(api.logout()).thenThrow(RuntimeException("network"))

        repo.logout()

        coVerify { tokenRepo.clearSession() }
        coVerify { fcmRepo.unregisterToken() }
    }

    @Test
    fun login_sendsEmailPassword() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "tok", user = user))
        )

        repo.login("x@y.z", "pw")

        verify(api).login(LoginRequest("x@y.z", "pw"))
    }
}

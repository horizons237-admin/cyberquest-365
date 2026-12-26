package com.horizons237.cyberquest365.data.repository

import com.horizons237.cyberquest365.data.api.ApiService
import com.horizons237.cyberquest365.data.model.AuthResponse
import com.horizons237.cyberquest365.data.model.MeResponse
import com.horizons237.cyberquest365.data.model.User
import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever
import retrofit2.Response

class FakeSessionStore : SessionStore {
    var accessToken: String? = null
    var username: String? = null
    var userId: String? = null
    var clearCount = 0

    override suspend fun saveSession(accessToken: String, username: String, userId: String) {
        this.accessToken = accessToken
        this.username = username
        this.userId = userId
    }

    override suspend fun clearSession() {
        accessToken = null
        username = null
        userId = null
        clearCount++
    }

    override suspend fun isLoggedIn(): Boolean = !accessToken.isNullOrBlank()
}

class FakeFcmRegistrar : FcmRegistrar {
    var registerCalls = 0
    var unregisterCalls = 0

    override suspend fun registerToken(token: String?) {
        registerCalls++
    }

    override suspend fun unregisterToken() {
        unregisterCalls++
    }
}

class AuthRepositoryTest {

    private lateinit var api: ApiService
    private lateinit var session: FakeSessionStore
    private lateinit var fcm: FakeFcmRegistrar
    private lateinit var repo: AuthRepository
    private var cookiesCleared = 0

    private val user = User(id = "u1", email = "a@b.c", username = "Alice")

    @Before
    fun setUp() {
        api = mock()
        session = FakeSessionStore()
        fcm = FakeFcmRegistrar()
        cookiesCleared = 0
        repo = AuthRepository(api, session, fcm, clearCookies = { cookiesCleared++ })
    }

    @Test
    fun login_success_savesSessionAndRegistersFcm() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "tok", user = user))
        )

        val result = repo.login("a@b.c", "secret")

        assertTrue(result.isSuccess)
        assertEquals("tok", session.accessToken)
        assertEquals("Alice", session.username)
        assertEquals("u1", session.userId)
        assertEquals(1, fcm.registerCalls)
    }

    @Test
    fun login_httpError_doesNotTouchSession() = runTest {
        whenever(api.login(any())).thenReturn(
            Response.error(401, "{}".toResponseBody("application/json".toMediaType()))
        )

        assertTrue(repo.login("a@b.c", "bad").isFailure)
        assertFalse(session.isLoggedIn())
        assertEquals(0, fcm.registerCalls)
    }

    @Test
    fun login_emptyBody_fails() = runTest {
        whenever(api.login(any())).thenReturn(Response.success(AuthResponse()))

        assertTrue(repo.login("a@b.c", "x").isFailure)
        assertEquals(null, session.accessToken)
    }

    @Test
    fun register_success() = runTest {
        whenever(api.register(any())).thenReturn(
            Response.success(AuthResponse(accessToken = "t2", user = user))
        )

        assertTrue(repo.register("a@b.c", "Alice", "secret").isSuccess)
        assertEquals("t2", session.accessToken)
        assertEquals(1, fcm.registerCalls)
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
    fun logout_clearsSessionAndCookiesEvenIfApiFails() = runTest {
        session.accessToken = "tok"
        whenever(api.logout()).thenThrow(RuntimeException("network"))

        repo.logout()

        assertEquals(1, fcm.unregisterCalls)
        assertEquals(1, session.clearCount)
        assertEquals(1, cookiesCleared)
        assertFalse(session.isLoggedIn())
    }
}

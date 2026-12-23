package com.horizons237.cyberquest365.ui.navigation

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

/**
 * Lightweight smoke for navigation routes (no Compose / Android runtime).
 */
class ScreenRoutesTest {

    @Test
    fun labDetail_create_embedsId() {
        assertEquals("lab/abc-123", Screen.LabDetail.create("abc-123"))
    }

    @Test
    fun coreRoutes_areStable() {
        assertEquals("login", Screen.Login.route)
        assertEquals("register", Screen.Register.route)
        assertEquals("home", Screen.Home.route)
        assertEquals("calendar", Screen.Calendar.route)
        assertEquals("leaderboard", Screen.Leaderboard.route)
        assertEquals("profile", Screen.Profile.route)
        assertEquals("lab/{labId}", Screen.LabDetail.route)
    }

    @Test
    fun labDetail_route_differsFromCreate() {
        assertNotEquals(Screen.LabDetail.route, Screen.LabDetail.create("x"))
    }
}

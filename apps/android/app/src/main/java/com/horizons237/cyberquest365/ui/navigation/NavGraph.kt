package com.horizons237.cyberquest365.ui.navigation

import com.horizons237.cyberquest365.ui.theme.ThemeMode

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.DateRange
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.annotation.StringRes
import com.horizons237.cyberquest365.R
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.horizons237.cyberquest365.data.api.SessionExpiredBus
import com.horizons237.cyberquest365.CyberQuestApp
import com.horizons237.cyberquest365.notifications.RequestNotificationPermission
import com.horizons237.cyberquest365.ui.screens.auth.LoginScreen
import com.horizons237.cyberquest365.ui.screens.auth.RegisterScreen
import com.horizons237.cyberquest365.ui.screens.calendar.CalendarScreen
import com.horizons237.cyberquest365.ui.screens.home.HomeScreen
import com.horizons237.cyberquest365.ui.screens.lab.LabDetailScreen
import com.horizons237.cyberquest365.ui.screens.leaderboard.LeaderboardScreen
import com.horizons237.cyberquest365.ui.screens.profile.ProfileScreen
import com.horizons237.cyberquest365.util.DeepLinkParser
import kotlinx.coroutines.runBlocking

sealed class Screen(val route: String) {
    data object Login : Screen("login")
    data object Register : Screen("register")
    data object Home : Screen("home")
    data object Calendar : Screen("calendar")
    data object LabDetail : Screen("lab/{labId}") { fun create(labId: String) = "lab/$labId" }
    data object Leaderboard : Screen("leaderboard")
    data object Profile : Screen("profile")
}

data class BottomNavItem(
    val screen: Screen,
    @StringRes val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
)

val bottomNavItems = listOf(
    BottomNavItem(Screen.Home, R.string.home, Icons.Filled.Home, Icons.Outlined.Home),
    BottomNavItem(Screen.Calendar, R.string.calendar, Icons.Filled.DateRange, Icons.Outlined.DateRange),
    BottomNavItem(Screen.Leaderboard, R.string.leaderboard, Icons.Filled.EmojiEvents, Icons.Outlined.EmojiEvents),
    BottomNavItem(Screen.Profile, R.string.profile, Icons.Filled.Person, Icons.Outlined.Person)
)

@Composable
fun AppNavGraph(
    deepLinkLabId: String? = null,
    sessionEpoch: Int = 0,
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    onThemeModeChange: (ThemeMode) -> Unit = {},
) {
    val context = LocalContext.current
    val app = context.applicationContext as CyberQuestApp
    var isLoggedIn by remember { mutableStateOf(runBlocking { app.tokenRepository.isLoggedIn() }) }
    val startDestination = if (isLoggedIn) Screen.Home.route else Screen.Login.route
    val navController = rememberNavController()
    LaunchedEffect(Unit) {
        SessionExpiredBus.events.collect {
            isLoggedIn = false
            navController.navigate(Screen.Login.route) {
                popUpTo(0) { inclusive = true }
                launchSingleTop = true
            }
        }
    }

    // Google OAuth deep link: token saved → bump sessionEpoch → go Home (no Activity recreate)
    LaunchedEffect(sessionEpoch) {
        if (sessionEpoch <= 0) return@LaunchedEffect
        val ok = app.tokenRepository.isLoggedIn()
        isLoggedIn = ok
        if (ok) {
            navController.navigate(Screen.Home.route) {
                popUpTo(0) { inclusive = true }
                launchSingleTop = true
            }
        }
    }

    var handledDeepLink by remember { mutableStateOf(false) }
    LaunchedEffect(deepLinkLabId, isLoggedIn) {
        if (!handledDeepLink && deepLinkLabId != null && isLoggedIn) {
            handledDeepLink = true
            navController.navigate(Screen.LabDetail.create(deepLinkLabId))
        }
    }

    if (isLoggedIn) {
        RequestNotificationPermission()
    }

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination
    val showBottomBar = bottomNavItems.any { item ->
        currentDestination?.hierarchy?.any { it.route == item.screen.route } == true
    }

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    bottomNavItems.forEach { item ->
                        val selected = currentDestination?.hierarchy?.any { it.route == item.screen.route } == true
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                navController.navigate(item.screen.route) {
                                    popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(if (selected) item.selectedIcon else item.unselectedIcon, contentDescription = stringResource(item.labelRes)) },
                            label = { Text(stringResource(item.labelRes)) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = startDestination,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Screen.Login.route) {
                LoginScreen(
                    onLoginSuccess = { navController.navigate(Screen.Home.route) { popUpTo(Screen.Login.route) { inclusive = true } } },
                    onNavigateToRegister = { navController.navigate(Screen.Register.route) }
                )
            }
            composable(Screen.Register.route) {
                RegisterScreen(
                    onRegisterSuccess = { navController.navigate(Screen.Home.route) { popUpTo(Screen.Login.route) { inclusive = true } } },
                    onNavigateToLogin = { navController.popBackStack() }
                )
            }
            composable(Screen.Calendar.route) {
                CalendarScreen(
                    onLabClick = { labId -> navController.navigate(Screen.LabDetail.create(labId)) }
                )
            }
            composable(Screen.Home.route) {
                HomeScreen(
                    onLabClick = { labId -> navController.navigate(Screen.LabDetail.create(labId)) },
                    onLoginClick = { navController.navigate(Screen.Login.route) }
                )
            }
            composable(Screen.LabDetail.route) { backStackEntry ->
                val labId = backStackEntry.arguments?.getString("labId") ?: return@composable
                LabDetailScreen(labId = labId, onBack = { navController.popBackStack() })
            }
            composable(Screen.Leaderboard.route) { LeaderboardScreen() }
            composable(Screen.Profile.route) {
                ProfileScreen(
                    onLogout = {
                        navController.navigate(Screen.Login.route) { popUpTo(0) { inclusive = true } }
                    },
                    themeMode = themeMode,
                    onThemeModeChange = onThemeModeChange,
                )
            }
        }
    }
}

fun Intent.extractLabId(): String? {
    val data: Uri? = data
    if (data != null) {
        DeepLinkParser.labIdFromUriString(data.toString())?.let { return it }
    }
    return getStringExtra("labId")?.takeIf { it.matches(Regex("^[A-Za-z0-9._-]{1,64}$")) }
}

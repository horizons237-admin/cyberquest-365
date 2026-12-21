package com.horizons237.cyberquest365.ui.theme

import android.content.Context

enum class ThemeMode(val storageValue: String, val label: String) {
    SYSTEM("system", "Auto"),
    LIGHT("light", "Jour"),
    DARK("dark", "Nuit");

    companion object {
        fun fromStorage(raw: String?): ThemeMode = when (raw?.lowercase()) {
            "light" -> LIGHT
            "dark" -> DARK
            else -> SYSTEM
        }
    }
}

object ThemePreferences {
    private const val PREFS_NAME = "cq_theme_prefs"
    private const val KEY_THEME_MODE = "theme_mode"

    fun load(context: Context): ThemeMode {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return ThemeMode.fromStorage(prefs.getString(KEY_THEME_MODE, ThemeMode.SYSTEM.storageValue))
    }

    fun save(context: Context, mode: ThemeMode) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_THEME_MODE, mode.storageValue)
            .apply()
    }
}

package com.horizons237.cyberquest365.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import androidx.core.content.getSystemService

object NotificationChannels {
    const val CHANNEL_QUESTS = "cq_quests"
    const val CHANNEL_GENERAL = "cq_general"

    fun createAll(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService<NotificationManager>() ?: return
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_QUESTS, "Quêtes du jour", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Nouvelle quête débloquée (minuit UTC)"
                enableVibration(true)
            }
        )
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL_GENERAL, "Général", NotificationManager.IMPORTANCE_DEFAULT)
        )
    }
}

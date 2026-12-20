package com.horizons237.cyberquest365.notifications

import android.util.Log
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.horizons237.cyberquest365.CyberQuestApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class CQFirebaseMessagingService : FirebaseMessagingService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onNewToken(token: String) {
        Log.d(TAG, "FCM token refreshed")
        scope.launch {
            val app = application as CyberQuestApp
            app.tokenRepository.saveFcmToken(token)
            app.fcmRepository.registerToken(token)
        }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val data = message.data
        val type = data["type"] ?: "general"
        val labId = data["labId"]
        val title = data["title"] ?: message.notification?.title ?: "CyberQuest 365"
        val body = data["body"] ?: message.notification?.body ?: "Une nouvelle quête t'attend !"
        val channel = if (type == "new_quest") NotificationChannels.CHANNEL_QUESTS else NotificationChannels.CHANNEL_GENERAL
        NotificationHelper.show(applicationContext, title, body, labId, channel)
    }

    companion object { private const val TAG = "CQ-FCM" }
}

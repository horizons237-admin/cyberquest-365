package com.horizons237.cyberquest365.notifications

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessaging
import com.horizons237.cyberquest365.CyberQuestApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

object FcmHelper {
    private const val TAG = "CQ-FCM"

    suspend fun fetchAndRegisterToken(context: Context) {
        try {
            val token = FirebaseMessaging.getInstance().token.await()
            val app = context.applicationContext as CyberQuestApp
            app.tokenRepository.saveFcmToken(token)
            app.fcmRepository.registerToken(token)
        } catch (e: Exception) {
            Log.w(TAG, "Failed to get FCM token: ${e.message}")
        }
    }

    fun hasNotificationPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    }
}

@Composable
fun RequestNotificationPermission(onResult: (Boolean) -> Unit = {}) {
    val context = LocalContext.current
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
        LaunchedEffect(Unit) {
            FcmHelper.fetchAndRegisterToken(context)
            onResult(true)
        }
        return
    }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            CoroutineScope(Dispatchers.IO + SupervisorJob()).launch {
                FcmHelper.fetchAndRegisterToken(context)
            }
        }
        onResult(granted)
    }
    LaunchedEffect(Unit) {
        if (FcmHelper.hasNotificationPermission(context)) {
            FcmHelper.fetchAndRegisterToken(context)
            onResult(true)
        } else {
            launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
}

# Retrofit / Gson
-keepattributes Signature
-keepattributes *Annotation*
-keep class com.horizons237.cyberquest365.data.model.** { *; }
-dontwarn retrofit2.**
-dontwarn okhttp3.**
-dontwarn okio.**

# Firebase Messaging
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.firebase.**
-dontwarn com.google.android.gms.**

# EncryptedSharedPreferences / Tink (security-crypto)
-keep class androidx.security.crypto.** { *; }
-keep class com.google.crypto.tink.** { *; }
-dontwarn com.google.crypto.tink.**

# Keep BuildConfig
-keep class com.horizons237.cyberquest365.BuildConfig { *; }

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

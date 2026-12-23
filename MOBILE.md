# CyberQuest 365 — Mobile status

## Android (`apps/android`)
- Auth JWT + refresh, EncryptedSharedPreferences, allowBackup=false
- Flavors prod/staging/local, minify release, Play App Signing docs
- Today lab, submit, hints, Custom Tabs sandbox
- Calendar, leaderboard, profile, friends, delete account
- FCM + certificate pinning (leaf + LE YE1)
- CI: `.github/workflows/android.yml` → APK artifacts

See `apps/android/PLAY_STORE.md` for store checklist.

## iOS (`apps/ios`)
- Auth login/register/refresh (Keychain), SessionHTTPGuard
- Tabs: Home, Calendar, Leaderboard, Profile
- Lab detail, friends, delete account
- Certificate issue (`POST /api/me/certificate`)
- Push scaffold: permission + device token → `POST /api/me/fcm-token`
  - Full delivery needs Firebase `GoogleService-Info.plist` + APNs key
- CI: `.github/workflows/ios-ci.yml` (generic Simulator destination)

Build: macOS + Xcode, or `gh workflow run ios-ci.yml`.

## Remaining ops
1. Play internal testing (upload keystore secrets in CI optional)
2. TestFlight (Apple team signing)
3. Firebase iOS app + APNs for production push

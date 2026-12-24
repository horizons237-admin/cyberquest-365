# CyberQuest 365 — Mobile status

## Android (`apps/android`)
- Auth JWT + refresh, EncryptedSharedPreferences, allowBackup=false
- Flavors prod/staging/local, minify release, Play App Signing docs
- Today lab, submit, hints, Custom Tabs sandbox
- Calendar, leaderboard, profile, friends, delete account, certificate
- FCM + certificate pinning (leaf + LE YE1)
- CI: `.github/workflows/android.yml` → APK artifacts

Store checklist: [`apps/android/PLAY_STORE.md`](apps/android/PLAY_STORE.md)

## iOS (`apps/ios`)
- Auth login/register/refresh (Keychain), SessionHTTPGuard
- Tabs: Home, Calendar, Leaderboard, Profile
- Lab detail, friends, delete account
- Certificate issue (`POST /api/me/certificate`)
- Push: permission + APNs device token via AppDelegate → `POST /api/me/fcm-token`
  - Production delivery still needs Firebase/APNs key (see TestFlight doc)
- CI: `.github/workflows/ios-ci.yml` (Simulator; generic destination)

Local / CI build: macOS + Xcode, or `gh workflow run ios-ci.yml`.

Store checklist: [`apps/ios/TESTFLIGHT.md`](apps/ios/TESTFLIGHT.md)

## Ops remaining (credentials required)
1. **Play** — upload keystore + internal testing track (`PLAY_STORE.md`)
2. **TestFlight** — Apple team signing + first build (`TESTFLIGHT.md`)
3. **Push iOS** — `GoogleService-Info.plist` and/or APNs `.p8` on server/Firebase

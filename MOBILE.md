# CyberQuest 365 — Mobile status

## Android (`apps/android`)
- Auth JWT + refresh, EncryptedSharedPreferences, allowBackup=false
- Flavors prod/staging/local, minify release, Play App Signing docs
- Today lab, submit, hints, Custom Tabs sandbox
- Calendar, leaderboard, profile, friends, delete account
- FCM + certificate pinning (leaf + LE YE1)
- Google Sign-In via browser OAuth + deep link `cyberquest://auth`
- Google button only if `GET /api/auth/google/enabled` → true
- CI: `.github/workflows/android.yml` → APK artifacts

See `apps/android/PLAY_STORE.md` for store checklist.

## iOS (`apps/ios`)
- Auth login/register/refresh (Keychain), SessionHTTPGuard
- Tabs: Home, Calendar, Leaderboard, Profile
- Lab detail, friends, delete account
- Certificate issue (`POST /api/me/certificate`)
- Push scaffold: permission + device token → `POST /api/me/fcm-token`
  - Full delivery needs Firebase `GoogleService-Info.plist` + APNs key
- Google Sign-In via Safari + URL scheme `cyberquest` + `applyExternalToken`
- CI: `.github/workflows/ios-ci.yml` (generic Simulator destination)

Build: macOS + Xcode, or `gh workflow run ios-ci.yml`.

Store checklist: [`apps/ios/TESTFLIGHT.md`](apps/ios/TESTFLIGHT.md)

## Google Sign-In (mobile)

Flow (no native Google SDK):

1. App opens `{API}/api/auth/google?client=mobile` in the browser
2. API encodes `client: mobile` in the OAuth `state` JWT
3. After Google consent, callback redirects to `cyberquest://auth?token=<accessJWT>`
4. **Android**: intent-filter `cyberquest://auth` → save token → `recreate()`
5. **iOS**: URL scheme `cyberquest` + `onOpenURL` → `SessionStore.applyExternalToken`

Requires `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` on the API and a **device** test (scheme return).

Web continues to use `/api/auth/google` without `client` → redirect to `{PUBLIC_URL}/auth/google?token=…`.

### Redeploy API (required for mobile redirect)

On the VPS (`~/cyberquest-365`):

```bash
bash scripts/redeploy-api.sh
# or manually:
git pull --ff-only origin main
docker compose build api && docker compose up -d api
```

## Remaining ops
1. **Redeploy API** (above) so `client=mobile` deep link is live
2. Play internal testing (upload keystore secrets in CI optional)
3. TestFlight (Apple team signing)
4. Firebase iOS app + APNs for production push

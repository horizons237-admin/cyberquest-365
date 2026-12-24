# CyberQuest 365 — TestFlight / App Store checklist

## Apple Developer

- [ ] Apple Developer Program membership active
- [ ] App ID `info.horizons237.cyberquest365` with capabilities:
  - Push Notifications
  - (optional later) Sign in with Apple if required by Guideline 4.8
- [ ] Distribution certificate + **App Store** provisioning profile
- [ ] (optional) APNs Auth Key (`.p8`) for Firebase / server push

## Xcode / local archive

```bash
brew install xcodegen
cd apps/ios && xcodegen generate
open CyberQuest365.xcodeproj
```

1. Select team under **Signing & Capabilities**
2. Add capability **Push Notifications** (and Background Modes → Remote notifications if not already in Info.plist)
3. Scheme **Any iOS Device (arm64)** → **Product → Archive**
4. Organizer → **Distribute App** → App Store Connect → Upload

Or CLI (once signing is configured):

```bash
xcodebuild -project CyberQuest365.xcodeproj -scheme CyberQuest365 \
  -configuration Release -archivePath build/CyberQuest365.xcarchive archive

xcodebuild -exportArchive -archivePath build/CyberQuest365.xcarchive \
  -exportOptionsPlist ExportOptions.plist -exportPath build/export
```

## App Store Connect

- [ ] Create app record (bundle id must match)
- [ ] Privacy Policy URL (same as Android, e.g. site `/privacy`)
- [ ] App Privacy questionnaire: email, product interaction, device ID / push token
- [ ] Age rating / content (CTF-style technical challenges)
- [ ] Screenshots for required device sizes
- [ ] Internal Testing group → add testers → submit build for TestFlight review (first build)

## Push (production)

Code path already exists:

1. `AppDelegate` → `didRegisterForRemoteNotifications` → `PushRegistration.storeDeviceToken`
2. `POST /api/me/fcm-token` with `platform: "ios"`

Still required for **delivery**:

- [ ] Firebase iOS app + `GoogleService-Info.plist` in the Xcode target (or native APNs only if backend sends APNs directly)
- [ ] Upload APNs key to Firebase Console **or** configure server with the `.p8` key
- [ ] Test on a **physical device** (simulator does not receive real remote push)

## API base URL

`Config/Info.plist` → `CQ365ApiBaseURL` (default production host).

## CI note

`.github/workflows/ios-ci.yml` builds for **Simulator only** (`CODE_SIGNING_ALLOWED=NO`).
It does **not** produce a TestFlight IPA. Signing stays on a Mac with your team credentials.

## Parity with Android store readiness

| Topic | Android | iOS |
|-------|---------|-----|
| Token storage | EncryptedSharedPreferences | Keychain |
| Backup | `allowBackup=false` | Keychain not in iCloud by default (`AfterFirstUnlockThisDeviceOnly`) |
| Delete account | Yes | Yes |
| Certificate issue | Yes | Yes |
| Push register API | FCM | Device token → same API (FCM/APNs ops pending) |
| TLS | Pinning + HTTPS | ATS (HTTPS default) |

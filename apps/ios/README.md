# CyberQuest 365 — iOS

SwiftUI app (iOS 17+), generated with [XcodeGen](https://github.com/yonaskolb/XcodeGen).

## Build

Requires **macOS + Xcode**. On Linux, use GitHub Actions:

```bash
gh workflow run ios-ci.yml
gh run watch --exit-status
```

Locally:

```bash
brew install xcodegen
cd apps/ios && xcodegen generate
open CyberQuest365.xcodeproj
```

## Features

- Auth: login, register, JWT refresh on 401
- Tabs: Home (today), Calendar, Leaderboard, Profile
- Lab detail: theory, flag submit, hints, sandbox link
- Friends: list / invite / accept
- Delete account (confirm pseudo)
- Push token registration scaffold → `POST /api/me/fcm-token`

## Push notifications (optional)

1. Enable **Push Notifications** capability in Xcode
2. Add `GoogleService-Info.plist` (Firebase iOS app)
3. Upload APNs key to Firebase Console
4. Bridge `didRegisterForRemoteNotifications` → `PushRegistration.shared.storeDeviceToken(_:)`

Until Firebase is configured, the app still requests notification permission and will post a token once one is stored.

## API base URL

`Info.plist` → `CQ365ApiBaseURL` (default `https://cyberquest365.horizons237.info`).

# CyberQuest 365 — Google Play checklist

## Signing

- [ ] Create **upload keystore** via `apps/android/scripts/generate-upload-keystore.sh` (never commit; store in CI secrets / password manager)
- [ ] Set in `local.properties` or CI env:
  - `CQ_UPLOAD_STORE_FILE`
  - `CQ_UPLOAD_STORE_PASSWORD`
  - `CQ_UPLOAD_KEY_ALIAS`
  - `CQ_UPLOAD_KEY_PASSWORD`
- [ ] Enable **Play App Signing** (Google holds the app signing key)
- [ ] Build: `./gradlew :app:bundleProdRelease` → upload the `.aab`

## Data safety form (Play Console)

Declare at least:

| Data type | Collected | Shared | Purpose |
|-----------|-----------|--------|---------|
| Email | Yes (account) | No | Account management |
| App activity (quests solved, XP) | Yes | No | App functionality |
| Device / FCM token | Yes | With Firebase | Push notifications |
| Crash logs (if Crashlytics added) | Optional | Google | Stability |

- [ ] Encryption in transit: **HTTPS** only (cleartext disabled except emulator `local` flavor)
- [ ] Users can request deletion: in-app **delete account** (`DELETE /api/me`)
- [ ] Privacy policy URL hosted (e.g. `https://cyberquest365.horizons237.info/legal/privacy`)

## Permissions

| Permission | Reason |
|------------|--------|
| `INTERNET` | API + sandbox links |
| `ACCESS_NETWORK_STATE` | Offline / error UX |
| `POST_NOTIFICATIONS` (API 33+) | Daily quest reminders (runtime prompt) |
| `WAKE_LOCK` | FCM delivery |

Do **not** request location, contacts, SMS, or storage.

## Store listing

- [ ] App name: **CyberQuest 365**
- [ ] Short description (80 chars) + full description
- [ ] Screenshots: phone (min 2), 7" / 10" tablet optional
- [ ] Feature graphic 1024×500
- [ ] High-res icon 512×512
- [ ] Category: Education / Puzzle
- [ ] Content rating questionnaire (IARC)
- [ ] Target audience: 13+ or 18+ as appropriate for CTF-style content

## Build flavors

| Flavor | Application ID suffix | BASE_URL |
|--------|----------------------|----------|
| `prod` | — | production |
| `staging` | `.staging` | staging (or prod until host exists) |
| `local` | `.local` | `http://10.0.2.2:3000/` (override via `CQ_LOCAL_BASE_URL`) |

Ship **only** `prodRelease` AAB to production track.

## Security already in the app (P0–P2)

- EncryptedSharedPreferences for access token + FCM token
- Encrypted persistence of refresh cookie
- `android:allowBackup="false"`
- Release minify + shrink resources
- JWT auto-refresh via OkHttp Authenticator
- Certificate pinning: leaf + Let's Encrypt YE1 in `network_security_config.xml` and `NetworkModule.PROD_PINS` (expires 2027-06-01)

## Certificate pinning (active)

Configured in `res/xml/network_security_config.xml` and `NetworkModule.PROD_PINS`:

| Role | SPKI SHA-256 |
|------|----------------|
| Leaf `cyberquest365.horizons237.info` | `msgShx01S2SmtHj6BUKV8T/w9aL18rHRdZYmyeTSY34=` |
| Intermediate Let's Encrypt YE1 | `brzvtCELCIZUo4sD/qPX0ccRtPsd3DY6RfmxpOU9oB4=` |

- `pin-set expiration`: **2027-06-01**
- OkHttp pinner applies on **release** builds only (`BuildConfig.DEBUG == false`)
- Rotate pins before expiration or when the leaf/intermediate changes

Regenerate pins:

```bash
openssl s_client -servername cyberquest365.horizons237.info \
  -connect cyberquest365.horizons237.info:443 -showcerts </dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

Upload keystore helper: `apps/android/scripts/generate-upload-keystore.sh`

## Pre-submit smoke

- [ ] Fresh install → register → login
- [ ] Today quest loads; submit flag (correct / incorrect)
- [ ] Calendar month navigation
- [ ] Leaderboard periods
- [ ] Profile logout / theme / delete account
- [ ] Kill app → cold start still authenticated (refresh cookie)
- [ ] Force 401 → refresh or session-expired → login screen
- [ ] Open sandbox (Custom Tabs)
- [ ] FCM: grant notification permission; receive test push

## CI suggestion

```bash
./gradlew :app:testProdDebugUnitTest
./gradlew :app:assembleProdRelease   # or bundleProdRelease with signing env
```

# Firebase (FCM + App Auth)

Design Ref: §2.6

## Quick start

```bash
# 1) Re-authenticate (browser required, once per machine)
firebase login --reauth

# 2) Create Firebase projects (if not exist)
#    firebase projects:create push-community-dev --display-name "Push Community Dev"
#    firebase projects:create push-community-prod --display-name "Push Community Prod"

# 3) Generate real configs + Dart options
pnpm setup:ios-firebase   # Xcode dev/prod schemes (already done once)
pnpm flutterfire:configure
```

## Generated files (local only — never commit)

Run `pnpm flutterfire:configure` on your machine. Output paths are **gitignored**.

| Flavor | iOS | Android | Dart |
|--------|-----|---------|------|
| dev | `app/ios/Runner/Firebase/dev/GoogleService-Info.plist` | `app/android/app/src/dev/google-services.json` | `app/lib/firebase_options_dev.dart` |
| prod | `app/ios/Runner/Firebase/prod/GoogleService-Info.plist` | `app/android/app/src/prod/google-services.json` | `app/lib/firebase_options_prod.dart` |

Templates: `*.example` next to each path above.

Xcode build copies flavor plist → `ios/Runner/GoogleService-Info.plist` via `copy_google_service_info.sh`.

## Firebase Console setup (per project)

1. **Authentication**: Anonymous, Google, Apple
2. **Cloud Messaging**: enabled
3. Register apps:
   - Android `com.pushcommunity.app.dev` / `com.pushcommunity.app`
   - iOS `com.pushcommunity.app.dev` / `com.pushcommunity.app`

## Server (Vercel)

Place service account JSON locally (gitignored) for Admin FCM + token verify:

```
firebase/service-account-dev.json   # gitignored
firebase/service-account-prod.json
```

## CI / non-interactive

```bash
firebase login:ci
export FIREBASE_TOKEN="..."
pnpm flutterfire:configure
```

## Custom project IDs

```bash
FIREBASE_DEV_PROJECT=my-dev-id FIREBASE_PROD_PROJECT=my-prod-id pnpm flutterfire:configure
```

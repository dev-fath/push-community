# Push Community Flutter App

## Firebase setup (required for Auth/FCM)

```bash
firebase login --reauth
pnpm flutterfire:configure
```

This writes real `GoogleService-Info.plist` (iOS) and `google-services.json` (Android) per flavor.

## Run (dev)

```bash
cd app
flutter pub get
flutter run --flavor dev \
  --dart-define=FLAVOR=dev \
  --dart-define=API_BASE_URL=http://127.0.0.1:3001
```

Android emulator API URL: `http://10.0.2.2:3001`

## iOS flavors

| Scheme | Bundle ID | Firebase plist |
|--------|-----------|----------------|
| dev | `com.pushcommunity.app.dev` | `ios/Runner/Firebase/dev/` |
| prod | `com.pushcommunity.app` | `ios/Runner/Firebase/prod/` |

Build phase `Copy GoogleService-Info.plist` selects flavor from Xcode configuration (`Debug-dev`, etc.).

## Android flavors

```bash
flutter run --flavor dev ...
flutter run --flavor prod ...
```

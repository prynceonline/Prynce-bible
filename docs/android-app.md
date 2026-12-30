# PRYNCE BIBLE Android app

PRYNCE BIBLE uses the same responsive Bible website and reader as its Android app. Capacitor packages the existing local web app; it does not create a separate Bible catalogue or duplicate the study database.

## Identity
- App name: PRYNCE BIBLE
- Android application ID: `com.prynceonline.bible`
- Runtime: Capacitor 8
- Source of truth: repository root on `main`

## Build
The GitHub Actions workflow `.github/workflows/build-android.yml` generates the Android project, syncs the website into it and builds a debug APK. Run it from Actions using **Build PRYNCE BIBLE Android app**. The APK is published as the workflow artifact `prynce-bible-android-debug`.

The debug APK is for installation/testing, not Play Store release. A production release still requires a protected signing key, release build configuration, privacy/data-safety review, device testing and Play Console submission. Never commit signing keys or passwords.

## Local development
```sh
npm install
npx cap add android
npx cap sync android
npx cap open android
```

## Important
- Bible text/audio availability remains subject to each edition's licence.
- Offline availability depends on the existing service worker and the user's saved chapters/editions.
- Verify Android audio, navigation, offline mode, accessibility and low-memory behaviour on physical devices before release.

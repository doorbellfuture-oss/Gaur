# DOOR BELL – Building the Android APK & iOS App

This cloud environment does not include Java, Gradle, or the Android SDK, so a compiled `.apk` binary cannot be generated directly inside the sandbox. Everything needed to produce a real, installable **DOOR BELL `.apk`** is already configured in this project.

## Option 1: Instant APK via PWABuilder (Easiest, No Code)
1. Publish your DOOR BELL app to a public HTTPS URL (Google AI Studio **Publish**).
2. Go to [https://www.pwabuilder.com](https://www.pwabuilder.com) and paste your published HTTPS URL.
3. Because this app already ships a complete Web App Manifest, service worker, `192x192` / `512x512` / maskable PNG icons, and offline fallback page, PWABuilder will verify it and generate a signed **Android `.apk` / `.aab`** package ready to download.

## Option 2: Automated Cloud APK Build (GitHub Actions)
1. Sync/push this repository to GitHub.
2. Open the **Actions** tab → **Build DOOR BELL Android APK** → **Run workflow** (optionally enter your published HTTPS URL).
3. Download the compiled `app-debug.apk` from the workflow **Artifacts** (`DOOR-BELL-android-apk`).

## Option 3: Build Locally in Android Studio (Capacitor)
1. Update `server.url` in `capacitor.config.json` to your published HTTPS URL (this ensures API calls for enquiries, admin dashboard, and AI assistant work inside the Android WebView).
2. Install Capacitor & add Android:
   ```bash
   npm install
   npm run build
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   npx cap open android
   ```
3. In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or **Generate Signed Bundle / APK** for Google Play).

## Option 4: Direct Mobile Install (No APK File Needed)
- On Android Chrome/Edge, open the live site and tap **Install App** to add DOOR BELL directly to your home screen as a standalone app.
- On iPhone Safari, tap **Share → Add to Home Screen**.

## Apple iOS (App Store)
```bash
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios
```
Configure signing team and icons in Xcode, then archive for TestFlight / App Store.

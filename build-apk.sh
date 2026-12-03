#!/usr/bin/env bash
set -euo pipefail

echo "▶ Building Tawseela web assets..."
npm run build

echo "▶ Syncing web assets into native Android Capacitor project..."
npx cap sync android

echo "▶ Compiling Android APK with Gradle..."
(
  cd android
  chmod +x gradlew
  ./gradlew assembleDebug
)

APK_PATH="android/app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK_PATH" ]; then
  echo "✅ APK generated successfully at: $APK_PATH"
else
  echo "❌ APK output not found. Ensure JDK 21 and Android SDK are installed."
  exit 1
fi

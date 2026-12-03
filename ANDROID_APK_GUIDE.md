# دليل بناء وتصدير نسخة الأندرويد (APK) لتطبيق توصيلة — Tawseela

تم تجهيز مشروع أندرويد أصلي كامل داخل مجلد **`android/`** باستخدام **Capacitor + Gradle** مع دمج ملفات التطبيق المبنية (`dist/`)، أيقونات التطبيق، وصلاحيات الموقع الجغرافي والميكروفون للبث الصوتي للأمان، بالإضافة إلى تهيئة **PWA** كاملة وملف بناء تلقائي عبر **GitHub Actions**.

## الطريقة 1: تحميل حزمة أندرويد الجاهزة من داخل التطبيق وبناء APK بضغطة واحدة
1. من داخل تطبيق توصيلة، اضغط زر **"تثبيت على الهاتف / APK"** في القائمة الجانبية ثم اختر **"تحميل مشروع Android (ZIP)"**.
2. فك ضغط الملف على جهازك ثم افتح مجلد `android/` داخل **Android Studio** واختر:
   `Build → Build Bundle(s) / APK(s) → Build APK(s)`
3. أو نفّذ الأمر المباشر من الطرفية (يتطلب JDK 21 و Android SDK):
   ```bash
   chmod +x build-apk.sh
   ./build-apk.sh
   ```
4. سيتم إنشاء ملف الـ APK في المسار:
   `android/app/build/outputs/apk/debug/app-debug.apk`

## الطريقة 2: بناء ملف APK سحابياً تلقائياً عبر GitHub Actions (بدون Android Studio)
يحتوي المشروع على ملف `.github/workflows/build-android-apk.yml` جاهز للعمل:
1. ارفع المشروع إلى مستودع GitHub.
2. افتح تبويب **Actions → Build Tawseela Android APK → Run workflow**.
3. خلال دقيقتين سيظهر لك ملف **`Tawseela-Android-APK`** جاهزاً للتحميل المباشر (`app-debug.apk`).

## الطريقة 3: استخراج APK موقّع خلال 30 ثانية عبر PWABuilder (بدون برمجة)
1. افتح **[PWABuilder.com](https://www.pwabuilder.com)**.
2. الصق رابط التطبيق المشترك (Shared App URL) واضغط **Start**.
3. اختر **Package For Stores → Android → Generate Package** لتحميل ملف **`app-release-signed.apk`** جاهز للتثبيت المباشر على هواتف أندرويد وملف `.aab` للنشر على Google Play.


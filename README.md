# توصيلة — Tawseela (`eg.tawseela.app`)

منصة متكاملة لحجز وتوصيل الركاب في مصر (ويب، تطبيق PWA، وتطبيق Android أصلي عبر Capacitor) تشمل واجهة الراكب، لوحة الكابتن، لوحة الإدارة والرقابة المركزية، خرائط Google Maps الحية مع تتبع لحظي عبر WebSockets، البث الصوتي للأمان وSOS، الشات المباشر، ومساعد الذكاء الاصطناعي عبر `@google/genai` من جهة الخادم.

---

## المميزات الرئيسية

- **دورة الرحلة الكاملة الآمنة**: طلب رحلة، تسعير موثوق من الخادم (مع معامل الذروة وأكواد الخصم)، مطابقة ذرية لأقرب كابتن متاح دون تكرار (Race-Condition Safe)، رمز تحقق **PIN** من 4 أرقام قبل بدء الرحلة، تتبع لحظي على الخريطة، إنهاء الرحلة، التقييم، وإصدار **فاتورة رحلة PDF** عبر `jsPDF`.
- **خرائط جوجل الحقيقية والاتصال اللحظي (`@vis.gl/react-google-maps` + `ws`)**:
  - البحث التلقائي عن العناوين (Places Autocomplete) وReverse Geocoding باللغتين العربية والإنجليزية.
  - حساب المسار الفعلي على الطرق (Routes API مع Fallback تلقائي إلى Directions API)، رسم الـ Polyline، وحساب المسافة والـ ETA بدقة، مع الإبقاء على الخريطة التفاعلية البديلة كـ Fallback آمن فقط عند غياب المفتاح أو تعذّر المصادقة.
  - بث إحداثيات السائقين والرحلات الحية عبر WebSocket (`/ws/fleet`) مع تحريك سلس لأيقونة السيارة وتدويرها وفق زاوية الاتجاه (`bearing`).
- **الأمان والتواصل والدعم الذكي**:
  - قواعد أمان **Firestore** محكمة (`firestore.rules`) متوافقة مع `security_spec.md` و`firebase-blueprint.json` لعزل بيانات الركاب والكباتن والإدارة ومنع تعديل الأسعار أو حالات الرحلة من جهة العميل.
  - البث الصوتي للأمان المباشر (`/ws/safety-audio`) وبلاغات الطوارئ **SOS**.
  - دردشة الدعم اللحظية (`/ws/support-chat`) ومساعد الذكاء الاصطناعي (`/api/ai/assistant`) باستخدام `@google/genai` من جهة الخادم فقط.
- **لوحة الإدارة وKYC**: مراجعة واعتماد وثائق الكباتن (KYC)، إدارة التسعيرة ومعامل الذروة، مراقبة الأسطول الحية، وإدارة بلاغات الطوارئ SOS.
- **دعم عربي أصيل (RTL) وتطبيق Android**: تهيئة كاملة `lang: 'ar'` و`dir: 'rtl'` في `vite-plugin-pwa` و`index.html` و`capacitor.config.json` (`androidScheme: https`).

---

## متطلبات التشغيل

- **Node.js**: الإصدار `22.x` أو أحدث (`npm` 10+).
- **لبناء تطبيق Android APK محلياً**:
  - **JDK 21** (Temurin / OpenJDK).
  - **Android SDK** (مع `ANDROID_HOME` مضبوطاً في متغيرات البيئة).
- **للتشغيل الفعلي للخرائط والذكاء الاصطناعي (اختياري)**:
  - مفتاح **Google Maps JavaScript API** مع تفعيل: Maps JavaScript API، Places API (New)، Routes API / Directions API، وGeocoding API.
  - مفتاح **Gemini API** (`GEMINI_API_KEY`) لخدمة المساعد الذكي على الخادم.

---

## إعداد متغيرات البيئة (`.env`)

انسخ ملف `.env.example` إلى `.env` ثم اضبط القيم المناسبة:

```bash
cp .env.example .env
```

| المتغير | النطاق | الوصف |
|---|---|---|
| `PORT` | الخادم فقط | منفذ خادم Express + WebSocket (الافتراضي: `3000`). |
| `GEMINI_API_KEY` | **الخادم فقط** | مفتاح Google Gemini لتشغيل `/api/ai/assistant` عبر `@google/genai` (لا يُضاف ببادئة `VITE_` أبداً). |
| `GEMINI_MODEL` | الخادم فقط | اسم نموذج Gemini (الافتراضي: `gemini-2.5-flash`). |
| `SAFETY_AUDIO_SECRET` | **الخادم فقط** | سر HMAC بطول 16+ حرفاً لتوقيع رموز جلسات الإدارة والبث الصوتي. |
| `VITE_API_URL` | العميل | عنوان REST API (اتركه فارغاً لاستخدام `/api` على نفس الخادم). |
| `VITE_WS_URL` | العميل | عنوان خادم WebSocket للأسطول والدعم والبث الصوتي (اتركه فارغاً لاستخدام نفس النطاق تلقائياً). |
| `VITE_GOOGLE_MAPS_API_KEY` | العميل | مفتاح Google Maps Browser API (عند تركه فارغاً تعمل الخريطة التفاعلية البديلة تلقائياً). |
| `VITE_GOOGLE_MAPS_MAP_ID` | العميل | معرّف الخريطة السحابية في Google Maps (الافتراضي: `DEMO_MAP_ID`). |

---

## التثبيت والتشغيل المحلي

### 1. تثبيت التبعيات
```bash
npm install
```

### 2. تشغيل الخادم الكامل (Express + WebSockets + Vite Middleware)
يُشغّل الخادم الموحد على المنفذ `3000` (`http://localhost:3000`) ويشمل واجهة التطبيق، مسارات `/api/*`، وقنوات `/ws/fleet` و`/ws/safety-audio` و`/ws/support-chat`:
```bash
npm run dev
```

### 3. تشغيل عميل Vite بشكل منفصل (اختياري للتطوير السريع على المنفذ `5173`)
```bash
npm run dev:client
```

### 4. الفحص والاختبارات والبناء الإنتاجي
```bash
# فحص TypeScript وقواعد أمان ESLint
npm run lint

# تشغيل اختبارات قواعد Firestore ووحدات الخادم والواجهة
npm test

# بناء نسخة الإنتاج (Web + PWA)
npm run build

# تشغيل نسخة الإنتاج
NODE_ENV=production npm start
```

---

## خطوات بناء تطبيق Android APK

### عبر سكريبت البناء المباشر (`build-apk.sh`)
تأكد من توفر **JDK 21** و**Android SDK** ثم نفّذ:
```bash
chmod +x build-apk.sh
./build-apk.sh
```
أو عبر npm:
```bash
npm run android:build-apk
```
يقوم السكريبت تلقائياً بـ:
1. بناء حزمة الويب (`npm run build`).
2. مزامنة الأصول مع مشروع Android Capacitor (`npx cap sync android`).
3. تجميع ملف Debug APK عبر Gradle (`./gradlew assembleDebug`).
4. إخراج الملف الجاهز في:
   `android/app/build/outputs/apk/debug/app-debug.apk`

### عبر GitHub Actions (سحابياً بدون Android Studio)
يحتوي المشروع على خطّي أنابيب جاهزين في `.github/workflows/`:
- `ci.yml`: يتحقق تلقائياً من `npm run lint` و`npm test` و`npm run build` عند كل Push أو Pull Request.
- `build-android-apk.yml`: يتحقق من الكود والاختبارات ثم يبني ويرفع حزمة `Tawseela-Android-APK` جاهزة للتحميل.

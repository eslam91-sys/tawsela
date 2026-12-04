import type express from 'express';
import { GoogleGenAI } from '@google/genai';

export interface AiAssistantRequest {
  message?: unknown;
  lang?: unknown;
  context?: {
    role?: unknown;
    activeRideId?: unknown;
    pickup?: unknown;
    destination?: unknown;
  };
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const TAWSEELA_SYSTEM_INSTRUCTION = `أنت المساعد الذكي الرسمي لمنصة توصيلة العالمية (Tawseela) لحجز وتوصيل الركاب في جميع دول العالم.
أجب بإيجاز ووضوح ومهنية بنفس لغة المستخدم (العربية أو الإنجليزية أو أي لغة يكتب بها).
معلومات المنصة:
- التغطية العالمية: تعمل المنصة في جميع الدول بدون قيود جغرافية، مع تسعير ديناميكي بعملة الدولة (USD, EUR, GBP, SAR, AED, KWD, EGP وغيرها) ووحدات المسافة (كم أو ميل) وإعداد عالمي افتراضي لأي دولة.
- الفئات المتاحة: اقتصادي (Standard)، مريح (Comfort)، فلاش السريع (Flash).
- الأمان: كل رحلة تحصل على رمز تحقق PIN من 4 أرقام يجب تأكيده قبل بدء الرحلة، بالإضافة إلى البث الصوتي المباشر للأمان وزر الطوارئ SOS وجهات اتصال الطوارئ الدولية بصيغة E.164.
- الدفع العالمي: تدعم المنصة بوابة Stripe العالمية (بطاقات دولية + Apple Pay + Google Pay) افتراضياً في جميع الدول، مع ربط تلقائي بالبوابات المحلية (مثل Mada/STC Pay، SEPA/Klarna، KNET، أو Fawry/InstaPay) حسب دولة الرحلة.
- الفواتير: يمكن تحميل فاتورة PDF رسمية لكل رحلة مكتملة بعملة الرحلة وتوقيت جهاز المستخدم المحلي.
- الكباتن (KYC): يقدم الكابتن وثائق الهوية ورخصة القيادة والمركبة للمراجعة والاعتماد من لوحة الإدارة.
لا تخترع أرقام هواتف خارجية أو بيانات سرية، ولا تكشف أبداً عن أي مفاتيح API أو تفاصيل داخلية للخادم.`;

function buildDeterministicFallbackReply(
  message: string,
  lang: 'ar' | 'en'
): string {
  const lower = message.toLowerCase();

  if (/pin|رمز|كود التحقق|تأكيد الرحلة/i.test(lower)) {
    return lang === 'ar'
      ? 'رمز التحقق (PIN) يتكون من 4 أرقام ويظهر لك تلقائياً فور تأكيد الرحلة ووصول الكابتن. شارك الرمز مع الكابتن عند الركوب فقط ليتم بدء الرحلة بأمان.'
      : 'Your 4-digit ride verification PIN appears automatically once your captain is matched and arriving. Share it with your captain when boarding to start the trip safely.';
  }

  if (/sos|طوارئ|أمان|صوت|ميكروفون|safety|audio/i.test(lower)) {
    return lang === 'ar'
      ? 'أثناء الرحلة يتفعّل درع الأمان الصوتي تلقائياً مع غرفة عمليات توصيلة، ويمكنك الضغط على زر «بلاغ طوارئ SOS» في أي لحظة لرفع تنبيه فوري للمشرفين مع موقعك المباشر.'
      : 'During an active trip, the Live Safety Audio Shield connects with Tawseela Operations. You can tap the Emergency SOS button anytime to alert supervisors immediately with your live coordinates.';
  }

  if (/pdf|فاتورة|ايصال|إيصال|invoice|receipt/i.test(lower)) {
    return lang === 'ar'
      ? 'يمكنك تحميل فاتورة الرحلة بصيغة PDF مباشرة بعد انتهاء الرحلة من شاشة التقييم، أو في أي وقت من «سجل الرحلات» بالضغط على زر «فاتورة PDF».'
      : 'You can download an official PDF trip invoice immediately upon trip completion, or anytime from Ride History by clicking the "PDF Invoice" button.';
  }

  if (/دفع|محفظة|سعر|اجرة|أجرة|خصم|stripe|apple|google|mada|sepa|promo|fare|price|wallet|currency|عملة/i.test(lower)) {
    return lang === 'ar'
      ? 'تحسب توصيلة الأجرة بشفافية من الخادم بعملة دولتك (مع تسعيرة عالمية افتراضية بـ USD لأي دولة). ندعم Stripe العالمي (البطاقات الدولية وApple Pay وGoogle Pay) بالإضافة للبوابات المحلية تلقائياً حسب بلد الرحلة.'
      : 'Tawseela calculates upfront fares server-side in your local currency (with a global USD fallback worldwide). We support Stripe globally (Cards, Apple Pay, Google Pay) plus country-specific local gateways automatically.';
  }

  if (/kyc|وثائق|رخصة|كابتن|سائق|captain|driver|document/i.test(lower)) {
    return lang === 'ar'
      ? 'لتفعيل حساب الكابتن، افتح «لوحة الكابتن» وأرسل بيانات التحقق (KYC): الرقم القومي، رخصة القيادة، ورخصة السيارة. ستقوم الإدارة بمراجعتها واعتمادها مباشرة من لوحة التحكم.'
      : 'To activate a Captain account, open the Captain Hub and submit your KYC details (National ID, Driver License, and Vehicle Registration) for admin verification.';
  }

  return lang === 'ar'
    ? 'أهلاً بك في مساعد توصيلة الذكي! يمكنني مساعدتك في حجز الرحلات، الأسعار وأكواد الخصم، رمز التحقق PIN، أمان الرحلة وبلاغات SOS، فواتير PDF، أو توثيق الكباتن (KYC). كيف يمكنني خدمتك الآن؟'
    : 'Welcome to the Tawseela AI Assistant! I can help with ride booking, fare estimates & promo codes, 4-digit PIN verification, Safety Audio & SOS, PDF invoices, or Captain KYC onboarding. How can I help?';
}

export function createAiAssistantHub(app: express.Express) {
  const rateBuckets = new Map<string, number[]>();

  const isRateLimited = (clientKey: string): boolean => {
    const now = Date.now();
    const recent = (rateBuckets.get(clientKey) ?? []).filter(
      (ts) => now - ts < RATE_LIMIT_WINDOW_MS
    );
    if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
      rateBuckets.set(clientKey, recent);
      return true;
    }
    recent.push(now);
    rateBuckets.set(clientKey, recent);
    return false;
  };

  app.post('/api/ai/assistant', async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');

    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.socket.remoteAddress) || 'local';

    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many assistant requests. Please wait a moment and try again.',
      });
      return;
    }

    const body = (req.body ?? {}) as AiAssistantRequest;
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';

    if (rawMessage.length < 1 || rawMessage.length > 1000) {
      res.status(400).json({
        error:
          lang === 'ar'
            ? 'يرجى كتابة رسالة بين 1 و1000 حرف.'
            : 'Message must be between 1 and 1000 characters.',
      });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
    const model = (process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim();

    if (!apiKey) {
      res.json({
        reply: buildDeterministicFallbackReply(rawMessage, lang),
        source: 'fallback',
        model: 'tawseela-local-assistant',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const contextNotes: string[] = [];
      if (body.context?.role === 'captain' || body.context?.role === 'rider') {
        contextNotes.push(`User role: ${body.context.role}`);
      }
      if (typeof body.context?.pickup === 'string' && body.context.pickup.trim()) {
        contextNotes.push(`Pickup: ${body.context.pickup.trim().slice(0, 120)}`);
      }
      if (typeof body.context?.destination === 'string' && body.context.destination.trim()) {
        contextNotes.push(`Destination: ${body.context.destination.trim().slice(0, 120)}`);
      }

      const prompt =
        contextNotes.length > 0
          ? `[Context: ${contextNotes.join(' | ')}]\nUser (${lang}): ${rawMessage}`
          : rawMessage;

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: TAWSEELA_SYSTEM_INSTRUCTION,
          temperature: 0.4,
          maxOutputTokens: 400,
        },
      });

      const replyText = (response.text ?? '').trim();
      if (!replyText) {
        throw new Error('Empty Gemini response');
      }

      res.json({
        reply: replyText,
        source: 'gemini',
        model,
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.json({
        reply: buildDeterministicFallbackReply(rawMessage, lang),
        source: 'fallback',
        model: 'tawseela-local-assistant',
        timestamp: new Date().toISOString(),
      });
    }
  });
}

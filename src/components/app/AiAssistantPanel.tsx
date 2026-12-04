import React, { useState } from 'react';
import { Bot, Loader2, Send, Sparkles, User } from 'lucide-react';
import type { StudioLanguage } from '../../types/tawseela.ts';
import { platformApi } from '../../services/platformApi.ts';

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'gemini' | 'fallback';
  time: string;
}

interface AiAssistantPanelProps {
  lang: StudioLanguage;
  userRole?: string;
  activeRideId?: string;
  pickup?: string;
  destination?: string;
}

const QUICK_PROMPTS = {
  ar: [
    'كيف يعمل رمز التحقق PIN قبل بدء الرحلة؟',
    'كيف أحمّل فاتورة الرحلة PDF؟',
    'ما هي أكواد الخصم وطرق الدفع المتاحة؟',
    'كيف أفعّل بلاغ الطوارئ SOS والبث الصوتي؟',
  ],
  en: [
    'How does the 4-digit ride PIN work?',
    'How do I download a PDF trip invoice?',
    'What promo codes and payment methods are supported?',
    'How do Emergency SOS and Safety Audio work?',
  ],
};

function nowClock(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  lang,
  userRole,
  activeRideId,
  pickup,
  destination,
}) => {
  const isAr = lang === 'ar';
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      id: 'ai-welcome',
      role: 'assistant',
      text: isAr
        ? 'مرحباً بك في مساعد توصيلة الذكي (مدعوم من الخادم عبر Gemini AI). اسألني عن الأسعار، رمز PIN، فواتير PDF، الأمان وSOS، أو توثيق الكباتن KYC.'
        : 'Welcome to the Tawseela AI Assistant (server-side Gemini AI). Ask about fares, ride PIN, PDF invoices, Safety SOS, or Captain KYC.',
      time: nowClock(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendPrompt = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      time: nowClock(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const res = await platformApi.askAiAssistant({
      message: clean,
      lang,
      context: {
        role: userRole,
        activeRideId,
        pickup,
        destination,
      },
    });

    const assistantMsg: AiMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: res.ok
        ? res.data.reply
        : isAr
        ? 'تعذر الوصول لمساعد توصيلة حالياً. يمكنك استخدام الشات المباشر مع فريق الدعم.'
        : 'Unable to reach Tawseela AI right now. You can use Live Support Chat.',
      source: res.ok ? res.data.source : 'fallback',
      time: nowClock(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setLoading(false);
  };

  return (
    <section
      data-testid="ai-assistant-panel"
      className="bg-white border border-[#DCE5E3] rounded-3xl overflow-hidden flex flex-col min-h-[520px]"
    >
      <header className="px-5 py-4 bg-[#072E33] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F5820D] text-[#072E33] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold">
              {isAr ? 'مساعد توصيلة الذكي (AI)' : 'Tawseela AI Assistant'}
            </h2>
            <p className="text-xs text-[#A5C6C8]">
              {isAr
                ? 'يعمل بأمان عبر الخادم (@google/genai) دون كشف أي مفاتيح للعميل'
                : 'Secured server-side via @google/genai'}
            </p>
          </div>
        </div>
      </header>

      {/* Quick Prompts */}
      <div className="px-4 py-3 bg-[#F6F9F8] border-b border-[#E5ECEA] flex flex-wrap gap-1.5">
        {QUICK_PROMPTS[lang].map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => void sendPrompt(q)}
            className="min-h-[32px] px-3 py-1 rounded-xl bg-white border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-medium text-[#072E33] transition-colors disabled:opacity-60"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[340px]">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-2.5 ${
              m.role === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                m.role === 'user'
                  ? 'bg-[#0E6B6D] text-white'
                  : 'bg-[#FFF4E5] text-[#F5820D]'
              }`}
            >
              {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div
              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#072E33] text-white'
                  : 'bg-[#F4F8F7] border border-[#DCE6E4] text-[#072E33]'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.text}</p>
              <p
                className={`mt-1 text-[10px] font-mono-tabular ${
                  m.role === 'user' ? 'text-[#9AC2C4]' : 'text-[#678285]'
                }`}
              >
                {m.time}
                {m.source === 'gemini' ? ' · Gemini AI' : ''}
              </p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#537377] px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0E6B6D]" />
            <span>{isAr ? 'جارٍ صياغة الإجابة...' : 'Thinking...'}</span>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="p-3.5 border-t border-[#E5ECEA] bg-white flex items-center gap-2"
      >
        <input
          type="text"
          data-testid="ai-assistant-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isAr ? 'اكتب سؤالك لمساعد توصيلة...' : 'Ask Tawseela AI anything...'
          }
          className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
        />
        <button
          type="submit"
          data-testid="ai-assistant-send-btn"
          disabled={loading || input.trim().length === 0}
          className="min-h-[44px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0E6B6D] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isAr ? 'إرسال' : 'Send'}</span>
        </button>
      </form>
    </section>
  );
};

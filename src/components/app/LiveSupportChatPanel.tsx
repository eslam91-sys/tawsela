import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Headphones,
  Loader2,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { StudioLanguage } from '../../types/tawseela.ts';
import type { CustomerSupportChatApi } from '../../hooks/useSupportChat.ts';
import {
  SUPPORT_CHAT_MAX_MESSAGE_LENGTH,
  SUPPORT_QUICK_TOPICS,
  formatChatTime,
} from '../../utils/supportChat.ts';

interface LiveSupportChatPanelProps {
  lang: StudioLanguage;
  chat: CustomerSupportChatApi;
  supportPhone?: string;
  compact?: boolean;
  onClose?: () => void;
}

export const LiveSupportChatPanel: React.FC<LiveSupportChatPanelProps> = ({
  lang,
  chat,
  supportPhone,
  compact = false,
  onClose,
}) => {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const isResolved = chat.thread?.status === 'resolved';

  // Mark messages read when chat panel is mounted/updated
  useEffect(() => {
    if (chat.unreadCount > 0) {
      chat.markAsRead();
    }
  }, [chat.unreadCount, chat.markAsRead]);

  // Smooth auto-scroll on new messages or typing state
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chat.messages.length, chat.agentTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
      chat.notifyTyping(false);
    };
  }, [chat.notifyTyping]);

  const handleDraftChange = (value: string) => {
    setInputError(null);
    setDraft(value);
    if (value.trim().length > 0) {
      chat.notifyTyping(true);
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
      typingTimerRef.current = window.setTimeout(() => {
        chat.notifyTyping(false);
      }, 2200);
    } else {
      chat.notifyTyping(false);
    }
  };

  const handleSend = async (e?: React.FormEvent, explicitText?: string, topicOverride?: string) => {
    e?.preventDefault();
    const toSend = explicitText ?? draft;
    const result = await chat.sendMessage(toSend, topicOverride);
    if (!result.ok) {
      if (result.error) setInputError(result.error);
      return;
    }
    setInputError(null);
    if (!explicitText) setDraft('');
    chat.notifyTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!chat.isSending && draft.trim().length > 0) {
        void handleSend();
      }
    }
  };

  return (
    <section
      data-testid={compact ? 'live-support-widget-panel' : 'live-support-chat-panel'}
      aria-label={isAr ? 'الشات المباشر مع خدمة العملاء' : 'Live Customer Support Chat'}
      className={`bg-white border border-[#DCE5E3] flex flex-col overflow-hidden ${
        compact ? 'rounded-2xl shadow-2xl h-[540px] max-h-[76vh]' : 'rounded-3xl min-h-[540px]'
      }`}
    >
      {/* Header */}
      <header className="px-4 sm:px-5 py-3.5 bg-[#072E33] text-white flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-[#0E6B6D] text-[#FBBF24] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm sm:text-base font-extrabold leading-snug truncate">
              {isAr ? 'خدمة عملاء توصيلة المباشرة' : 'Tawseela Live Support'}
            </h2>
            <p className="text-xs text-[#A5C6C8] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
              <span className="whitespace-nowrap">
                {chat.wsConnected
                  ? chat.onlineAgentsCount > 0
                    ? isAr
                      ? `متصل مباشر · ${chat.onlineAgentsCount} متاح الآن`
                      : `Live · ${chat.onlineAgentsCount} online`
                    : isAr
                    ? 'متصل مباشر · الدعم متاح'
                    : 'Live · Support ready'
                  : isAr
                  ? 'جارٍ إعادة الاتصال...'
                  : 'Reconnecting...'}
              </span>
              {supportPhone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono-tabular whitespace-nowrap shrink-0">
                    {supportPhone}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!chat.wsConnected && (
            <button
              type="button"
              onClick={chat.retryConnection}
              aria-label={isAr ? 'إعادة الاتصال بالمحادثة' : 'Reconnect chat'}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#0D464D] hover:bg-[#135A62] text-white flex items-center justify-center transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق الشات المباشر' : 'Close live chat'}
              className="min-w-[40px] min-h-[40px] rounded-xl text-[#A5C6C8] hover:text-white hover:bg-[#0D464D] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* Topic selector bar */}
      <div className="px-4 py-2.5 bg-[#F8FAF9] border-b border-[#E5ECEA] flex items-center justify-between gap-3 shrink-0">
        <label
          htmlFor={compact ? 'widget-chat-topic' : 'page-chat-topic'}
          className="text-xs font-semibold text-[#476467] whitespace-nowrap shrink-0"
        >
          {isAr ? 'موضوع المحادثة' : 'Topic'}
        </label>
        <select
          id={compact ? 'widget-chat-topic' : 'page-chat-topic'}
          value={chat.topic}
          disabled={isResolved}
          onChange={(e) => chat.setTopic(e.target.value)}
          className="min-h-[38px] max-w-[220px] px-3 rounded-xl border border-[#D4E0DE] bg-white text-xs font-semibold text-[#072E33] focus:outline-none focus:border-[#0E6B6D] disabled:opacity-60"
        >
          {SUPPORT_QUICK_TOPICS.map((item) => {
            const label = isAr ? item.labelAr : item.labelEn;
            return (
              <option key={item.id} value={label}>
                {label}
              </option>
            );
          })}
        </select>
      </div>

      {/* Error banner with retry */}
      {chat.connectionError && !chat.wsConnected && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-900"
        >
          <span className="font-medium">{chat.connectionError}</span>
          <button
            type="button"
            onClick={chat.retryConnection}
            className="min-h-[34px] px-3 rounded-lg bg-amber-900 text-white font-semibold whitespace-nowrap shrink-0 hover:bg-amber-800"
          >
            {isAr ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* Messages Viewport */}
      <div
        data-testid="live-support-messages-list"
        className="flex-1 overflow-y-auto px-4 py-4 bg-[#F6F9F8] flex flex-col gap-3"
      >
        {/* State 1: Skeleton Loading */}
        {chat.isLoading ? (
          <div className="flex flex-col gap-3 animate-pulse" aria-busy="true">
            <div className="w-3/4 h-12 rounded-2xl bg-[#E4ECEA] self-start" />
            <div className="w-2/3 h-14 rounded-2xl bg-[#DCE8E6] self-end" />
            <div className="w-1/2 h-10 rounded-2xl bg-[#E4ECEA] self-start" />
          </div>
        ) : chat.messages.length === 0 ? (
          /* State 2: Empty State with Quick Topic Starters */
          <div className="my-auto py-4 flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E6F1F0] text-[#0E6B6D] flex items-center justify-center">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div className="max-w-xs space-y-1">
              <p className="text-sm font-bold text-[#072E33]">
                {isAr ? 'ابدأ محادثة مباشرة مع خدمة العملاء' : 'Start a live chat with support'}
              </p>
              <p className="text-xs text-[#537377] leading-relaxed">
                {isAr
                  ? 'اختر أحد المواضيع السريعة أدناه أو اكتب استفسارك مباشرة وسيرد عليك فريقنا.'
                  : 'Pick a quick topic below or write your question and our support team will reply live.'}
              </p>
            </div>
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUPPORT_QUICK_TOPICS.map((item) => {
                const label = isAr ? item.labelAr : item.labelEn;
                const starter = isAr ? item.starterAr : item.starterEn;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={chat.isSending}
                    onClick={() => void handleSend(undefined, starter, label)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4E0DE] bg-white hover:border-[#0E6B6D] hover:bg-[#F0F7F6] text-start text-xs font-semibold text-[#072E33] transition-colors disabled:opacity-50"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* State 3: Populated Live Conversation */
          <>
            {chat.hasMoreMessages && (
              <button
                type="button"
                disabled={chat.loadingOlder}
                onClick={() => void chat.loadOlderMessages()}
                className="self-center min-h-[36px] px-4 rounded-xl border border-[#D4E0DE] bg-white hover:bg-[#F0F7F6] text-xs font-semibold text-[#0E6B6D] flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {chat.loadingOlder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isAr ? 'تحميل رسائل أقدم' : 'Load older messages'}</span>
              </button>
            )}

            {chat.messages.map((msg) => {
              const isCustomer = msg.senderRole === 'customer';
              return (
                <article
                  key={msg.id}
                  data-testid={`chat-msg-${msg.senderRole}`}
                  className={`max-w-[85%] flex flex-col gap-1 ${
                    isCustomer ? 'self-end items-end' : 'self-start items-start'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-[#537377] px-1">
                    <span className="font-semibold">
                      {isCustomer
                        ? isAr
                          ? 'أنت'
                          : 'You'
                        : msg.senderName || (isAr ? 'خدمة العملاء' : 'Support')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time className="font-mono-tabular">{formatChatTime(msg.createdAtMs, lang)}</time>
                  </div>
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isCustomer
                        ? 'bg-[#072E33] text-white rounded-ee-sm'
                        : 'bg-white border border-[#DCE5E3] text-[#072E33] rounded-es-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {isCustomer && (
                    <span className="text-[10px] text-[#678285] flex items-center gap-1 px-1">
                      {msg.status === 'sending' ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{isAr ? 'جارٍ الإرسال' : 'Sending'}</span>
                        </>
                      ) : (
                        <>
                          <CheckCheck className="w-3 h-3 text-[#0E6B6D]" />
                          <span>{isAr ? 'تم التسليم' : 'Delivered'}</span>
                        </>
                      )}
                    </span>
                  )}
                </article>
              );
            })}

            {chat.agentTyping && (
              <div
                aria-live="polite"
                className="self-start px-3.5 py-2 rounded-2xl bg-white border border-[#DCE5E3] text-xs font-medium text-[#0E6B6D]"
              >
                {isAr ? 'ممثل خدمة العملاء يكتب الآن...' : 'Support agent is typing...'}
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Footer Composer or Resolved Banner */}
      {isResolved ? (
        <div className="p-4 bg-white border-t border-[#E5ECEA] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-xs font-semibold text-[#072E33]">
            {isAr
              ? 'تم إغلاق هذه المحادثة بواسطة خدمة العملاء.'
              : 'This conversation has been marked as resolved.'}
          </p>
          <button
            type="button"
            onClick={chat.startNewConversation}
            className="min-h-[44px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isAr ? 'بدء محادثة جديدة' : 'Start New Chat'}</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSend(e)}
          className="p-3.5 bg-white border-t border-[#E5ECEA] flex flex-col gap-2 shrink-0"
        >
          <div className="flex items-end gap-2">
            <label htmlFor={compact ? 'widget-chat-input' : 'page-chat-input'} className="sr-only">
              {isAr ? 'اكتب رسالتك لخدمة العملاء' : 'Type your message to support'}
            </label>
            <textarea
              id={compact ? 'widget-chat-input' : 'page-chat-input'}
              data-testid="customer-chat-input"
              rows={1}
              maxLength={SUPPORT_CHAT_MAX_MESSAGE_LENGTH}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isAr ? 'اكتب رسالتك لخدمة العملاء...' : 'Type your message to support...'
              }
              className="flex-1 min-h-[44px] max-h-28 px-3.5 py-2.5 rounded-xl border border-[#D4E0DE] bg-[#F8FAF9] text-sm text-[#072E33] resize-none focus:outline-none focus:border-[#0E6B6D]"
            />
            <button
              type="submit"
              data-testid="customer-chat-send-btn"
              disabled={chat.isSending || draft.trim().length === 0}
              aria-label={isAr ? 'إرسال الرسالة' : 'Send message'}
              className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#F5820D] hover:bg-[#DC7207] text-[#072E33] font-bold text-sm flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {chat.isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{isAr ? 'إرسال' : 'Send'}</span>
            </button>
          </div>
          {inputError && <p className="text-xs font-semibold text-red-600">{inputError}</p>}
        </form>
      )}
    </section>
  );
};

interface LiveSupportChatWidgetProps {
  lang: StudioLanguage;
  chat: CustomerSupportChatApi;
  supportPhone?: string;
  hidden?: boolean;
}

export const LiveSupportChatWidget: React.FC<LiveSupportChatWidgetProps> = ({
  lang,
  chat,
  supportPhone,
  hidden = false,
}) => {
  const isAr = lang === 'ar';
  const [open, setOpen] = useState(false);

  if (hidden) return null;

  return (
    <div className="fixed bottom-16 lg:bottom-6 end-4 lg:end-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[360px] max-w-[calc(100vw-2rem)]">
          <LiveSupportChatPanel
            lang={lang}
            chat={chat}
            supportPhone={supportPhone}
            compact={true}
            onClose={() => setOpen(false)}
          />
        </div>
      )}

      <button
        type="button"
        data-testid="live-support-launcher-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={
          open
            ? isAr
              ? 'إغلاق محادثة خدمة العملاء'
              : 'Close live support chat'
            : isAr
            ? 'فتح الشات المباشر مع خدمة العملاء'
            : 'Open live customer support chat'
        }
        className="min-h-[48px] px-4 rounded-full bg-[#072E33] hover:bg-[#0D464D] text-white shadow-lg border border-[#145B63] flex items-center gap-2.5 text-sm font-bold transition-transform active:scale-[0.98]"
      >
        <span className="relative flex items-center justify-center">
          {open ? (
            <X className="w-5 h-5 text-[#FBBF24]" />
          ) : (
            <MessageCircle className="w-5 h-5 text-[#FBBF24]" />
          )}
        </span>
        <span className="whitespace-nowrap">
          {open
            ? isAr
              ? 'إغلاق الشات'
              : 'Close Chat'
            : isAr
            ? 'خدمة العملاء'
            : 'Live Support'}
        </span>
        {!open && chat.unreadCount > 0 && (
          <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#F5820D] text-[#072E33] text-xs font-extrabold font-mono-tabular flex items-center justify-center">
            {chat.unreadCount}
          </span>
        )}
      </button>
    </div>
  );
};

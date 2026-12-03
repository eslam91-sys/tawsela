import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Headphones,
  Loader2,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  User,
} from 'lucide-react';
import type { StudioLanguage, SupportChatStatus } from '../../types/tawseela.ts';
import type { AdminSupportChatApi } from '../../hooks/useSupportChat.ts';
import {
  ADMIN_QUICK_REPLIES,
  SUPPORT_CHAT_MAX_MESSAGE_LENGTH,
  filterSupportThreads,
  formatChatTime,
} from '../../utils/supportChat.ts';

interface AdminLiveSupportPanelProps {
  lang: StudioLanguage;
  adminChat: AdminSupportChatApi;
}

export const AdminLiveSupportPanel: React.FC<AdminLiveSupportPanelProps> = ({
  lang,
  adminChat,
}) => {
  const isAr = lang === 'ar';
  const [statusFilter, setStatusFilter] = useState<'all' | SupportChatStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const filteredThreads = useMemo(
    () =>
      filterSupportThreads(adminChat.threads, {
        statusFilter,
        searchQuery,
      }),
    [adminChat.threads, statusFilter, searchQuery]
  );

  const activeThread = adminChat.selectedThread;
  const activeMessages = activeThread
    ? adminChat.messagesByThread[activeThread.id] ?? []
    : [];
  const hasMore = activeThread ? Boolean(adminChat.hasMoreByThread[activeThread.id]) : false;

  const openThreadsCount = useMemo(
    () => adminChat.threads.filter((t) => t.status === 'open').length,
    [adminChat.threads]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages.length, activeThread?.id, activeThread?.customerTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const handleSelectThread = (threadId: string) => {
    adminChat.selectThread(threadId);
    setReplyError(null);
    setMobileShowDetail(true);
  };

  const handleReplyChange = (value: string) => {
    setReplyError(null);
    setReplyDraft(value);
    if (!activeThread) return;
    if (value.trim().length > 0) {
      adminChat.notifyTyping(activeThread.id, true);
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
      typingTimerRef.current = window.setTimeout(() => {
        adminChat.notifyTyping(activeThread.id, false);
      }, 2200);
    } else {
      adminChat.notifyTyping(activeThread.id, false);
    }
  };

  const handleSendReply = async (e?: React.FormEvent, explicitText?: string) => {
    e?.preventDefault();
    if (!activeThread) return;
    const text = explicitText ?? replyDraft;
    const result = await adminChat.sendReply(activeThread.id, text);
    if (!result.ok) {
      if (result.error) setReplyError(result.error);
      return;
    }
    setReplyError(null);
    if (!explicitText) setReplyDraft('');
    adminChat.notifyTyping(activeThread.id, false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!adminChat.isSending && replyDraft.trim().length > 0) {
        void handleSendReply();
      }
    }
  };

  return (
    <div data-testid="admin-live-support-panel" className="flex flex-col gap-5">
      {/* Summary Metrics Row (Clean unboxed tabular figures) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs text-slate-500">
              {isAr ? 'المحادثات المفتوحة' : 'Open Conversations'}
            </p>
            <p className="text-xl font-extrabold text-slate-900 font-mono-tabular">
              {openThreadsCount}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
          <div>
            <p className="text-xs text-slate-500">
              {isAr ? 'رسائل غير مقروءة' : 'Unread Messages'}
            </p>
            <p className="text-xl font-extrabold text-[#B45309] font-mono-tabular">
              {adminChat.totalUnread}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
          <div>
            <p className="text-xs text-slate-500">
              {isAr ? 'حالة قناة الدعم' : 'Channel Status'}
            </p>
            <p
              className={`text-sm font-bold mt-0.5 ${
                adminChat.wsConnected ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {adminChat.wsConnected
                ? isAr
                  ? `متصل مباشر (${adminChat.onlineAgentsCount} مشرف)`
                  : `Connected (${adminChat.onlineAgentsCount} online)`
                : isAr
                ? 'جارٍ إعادة الاتصال...'
                : 'Reconnecting...'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={adminChat.retryConnection}
          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isAr ? 'تحديث الاتصال' : 'Refresh'}</span>
        </button>
      </div>

      {adminChat.connectionError && !adminChat.wsConnected && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900"
        >
          <span className="font-semibold">{adminChat.connectionError}</span>
          <button
            type="button"
            onClick={adminChat.retryConnection}
            className="min-h-[34px] px-3 rounded-lg bg-amber-900 text-white font-semibold whitespace-nowrap shrink-0"
          >
            {isAr ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* Master-Detail Live Support Workspace */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* Left Column: Inbox Thread List */}
        <aside
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-e border-slate-200 flex flex-col ${
            mobileShowDetail ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-slate-200 flex flex-col gap-2.5 bg-slate-50/70">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <label htmlFor="admin-chat-search" className="sr-only">
                {isAr ? 'بحث في المحادثات' : 'Search conversations'}
              </label>
              <input
                id="admin-chat-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث بالاسم، الهاتف، أو الموضوع...' : 'Search by name, phone, or topic...'}
                className="w-full min-h-[40px] ps-9 pe-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/70">
              {(
                [
                  { id: 'all', label: isAr ? 'الكل' : 'All' },
                  { id: 'open', label: isAr ? 'مفتوحة' : 'Open' },
                  { id: 'resolved', label: isAr ? 'محلولة' : 'Resolved' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {adminChat.isLoading ? (
              <div className="p-4 space-y-3 animate-pulse">
                <div className="h-16 rounded-xl bg-slate-100" />
                <div className="h-16 rounded-xl bg-slate-100" />
                <div className="h-16 rounded-xl bg-slate-100" />
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {isAr
                  ? 'لا توجد محادثات مطابقة للتصفية الحالية.'
                  : 'No conversations match the current filter.'}
              </div>
            ) : (
              filteredThreads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    data-testid={`admin-thread-item-${thread.id}`}
                    onClick={() => handleSelectThread(thread.id)}
                    className={`w-full text-start p-3.5 transition-colors flex flex-col gap-1.5 ${
                      isSelected ? 'bg-[#ECF6F5]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {thread.customerName}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono-tabular shrink-0">
                        {formatChatTime(thread.updatedAtMs, lang)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span>
                        {thread.customerRole === 'captain'
                          ? isAr
                            ? 'كابتن'
                            : 'Captain'
                          : isAr
                          ? 'راكب'
                          : 'Rider'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{thread.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold shrink-0 ${
                          thread.status === 'open' ? 'text-[#B45309]' : 'text-emerald-700'
                        }`}
                      >
                        {thread.status === 'open'
                          ? isAr
                            ? 'مفتوحة'
                            : 'Open'
                          : isAr
                          ? 'تم الحل'
                          : 'Resolved'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-600 truncate">
                        {thread.customerTyping
                          ? isAr
                            ? 'العميل يكتب الآن...'
                            : 'Customer is typing...'
                          : thread.lastMessageText}
                      </p>
                      {thread.unreadByAdmin > 0 && (
                        <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#F5820D] text-[#072E33] text-[11px] font-extrabold font-mono-tabular flex items-center justify-center shrink-0">
                          {thread.unreadByAdmin}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Column: Live Conversation Transcript & Reply Composer */}
        <section
          className={`lg:col-span-8 flex flex-col bg-[#F8FAF9] ${
            mobileShowDetail ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                {isAr ? 'اختر محادثة للبدء في الرد' : 'Select a conversation to reply'}
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                {isAr
                  ? 'ستظهر جميع رسائل الركاب والكباتن هنا بشكل لحظي فور إرسالها.'
                  : 'All incoming live chat messages from riders and captains appear here in real time.'}
              </p>
            </div>
          ) : (
            <>
              {/* Active Thread Header */}
              <header className="px-4 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    aria-label={isAr ? 'العودة لقائمة المحادثات' : 'Back to threads'}
                    className="lg:hidden min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-700"
                  >
                    <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  </button>

                  <div className="w-10 h-10 rounded-xl bg-[#072E33] text-[#FBBF24] flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-slate-900 truncate">
                      {activeThread.customerName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>
                        {activeThread.customerRole === 'captain'
                          ? isAr
                            ? 'كابتن'
                            : 'Captain'
                          : isAr
                          ? 'راكب'
                          : 'Rider'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeThread.topic}</span>
                      {activeThread.customerPhone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="font-mono-tabular inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {activeThread.customerPhone}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="admin-toggle-thread-status-btn"
                  onClick={() =>
                    adminChat.updateThreadStatus(
                      activeThread.id,
                      activeThread.status === 'open' ? 'resolved' : 'open'
                    )
                  }
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    activeThread.status === 'open'
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  {activeThread.status === 'open' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isAr ? 'إنهاء وتم الحل' : 'Mark Resolved'}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>{isAr ? 'إعادة فتح المحادثة' : 'Reopen Chat'}</span>
                    </>
                  )}
                </button>
              </header>

              {/* Messages Feed */}
              <div
                data-testid="admin-chat-messages-list"
                className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 max-h-[420px]"
              >
                {hasMore && (
                  <button
                    type="button"
                    disabled={adminChat.loadingOlder}
                    onClick={() => void adminChat.loadOlderMessages(activeThread.id)}
                    className="self-center min-h-[36px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0E6B6D] flex items-center gap-2"
                  >
                    {adminChat.loadingOlder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isAr ? 'تحميل رسائل أقدم' : 'Load older messages'}</span>
                  </button>
                )}

                {activeMessages.map((msg) => {
                  const isAgent = msg.senderRole === 'agent';
                  return (
                    <article
                      key={msg.id}
                      data-testid={`admin-msg-${msg.senderRole}`}
                      className={`max-w-[82%] flex flex-col gap-1 ${
                        isAgent ? 'self-end items-end' : 'self-start items-start'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 px-1">
                        <span className="font-semibold">
                          {isAgent ? (isAr ? 'أنت (خدمة العملاء)' : 'You (Support)') : msg.senderName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time className="font-mono-tabular">
                          {formatChatTime(msg.createdAtMs, lang)}
                        </time>
                      </div>
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isAgent
                            ? 'bg-[#0E6B6D] text-white rounded-ee-sm'
                            : 'bg-white border border-slate-200 text-slate-900 rounded-es-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </article>
                  );
                })}

                {activeThread.customerTyping && (
                  <div className="self-start px-3.5 py-2 rounded-2xl bg-white border border-slate-200 text-xs font-medium text-[#0E6B6D]">
                    {isAr ? `${activeThread.customerName} يكتب الآن...` : `${activeThread.customerName} is typing...`}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Human Agent Quick Replies + Composer */}
              <div className="p-3.5 bg-white border-t border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0 flex items-center gap-1">
                    <Headphones className="w-3.5 h-3.5" />
                    {isAr ? 'ردود سريعة:' : 'Quick replies:'}
                  </span>
                  {ADMIN_QUICK_REPLIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleReplyChange(isAr ? item.textAr : item.textEn)}
                      className="min-h-[32px] px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#ECF6F5] hover:border-[#0E6B6D] text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors"
                    >
                      {isAr ? item.labelAr : item.labelEn}
                    </button>
                  ))}
                </div>

                <form onSubmit={(e) => void handleSendReply(e)} className="flex items-end gap-2">
                  <label htmlFor="admin-chat-reply-input" className="sr-only">
                    {isAr ? 'اكتب رد خدمة العملاء' : 'Type support agent reply'}
                  </label>
                  <textarea
                    id="admin-chat-reply-input"
                    data-testid="admin-chat-reply-input"
                    rows={1}
                    maxLength={SUPPORT_CHAT_MAX_MESSAGE_LENGTH}
                    value={replyDraft}
                    onChange={(e) => handleReplyChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      isAr
                        ? 'اكتب ردك المباشر للعميل...'
                        : 'Type your live reply to the customer...'
                    }
                    className="flex-1 min-h-[44px] max-h-28 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 resize-none focus:outline-none focus:border-[#0E6B6D] focus:bg-white"
                  />
                  <button
                    type="submit"
                    data-testid="admin-chat-send-btn"
                    disabled={adminChat.isSending || replyDraft.trim().length === 0}
                    className="min-h-[44px] px-4 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45 transition-colors"
                  >
                    {adminChat.isSending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{isAr ? 'إرسال الرد' : 'Send Reply'}</span>
                  </button>
                </form>
                {replyError && <p className="text-xs font-semibold text-red-600">{replyError}</p>}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

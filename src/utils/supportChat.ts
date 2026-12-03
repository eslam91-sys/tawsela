import type {
  StudioLanguage,
  SupportChatMessage,
  SupportChatSenderRole,
  SupportChatStatus,
  SupportChatThread,
  UserRole,
} from '../types/tawseela.ts';
import { clampPageSize, DEFAULT_PAGE_SIZE } from './performance.ts';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SUPPORT_CHAT_ID_PATTERN = '^[a-zA-Z0-9_\\-]+$';
export const SUPPORT_CHAT_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const SUPPORT_CHAT_MAX_ID_LENGTH = 128;
export const SUPPORT_CHAT_MAX_NAME_LENGTH = 80;
export const SUPPORT_CHAT_MAX_PHONE_LENGTH = 32;
export const SUPPORT_CHAT_MAX_TOPIC_LENGTH = 80;
export const SUPPORT_CHAT_MAX_MESSAGE_LENGTH = 1000;
export const SUPPORT_CHAT_MAX_PREVIEW_LENGTH = 160;
export const SUPPORT_CHAT_DEFAULT_PAGE_SIZE = DEFAULT_PAGE_SIZE;

export interface SupportQuickTopic {
  id: string;
  labelAr: string;
  labelEn: string;
  starterAr: string;
  starterEn: string;
}

export const SUPPORT_QUICK_TOPICS: ReadonlyArray<SupportQuickTopic> = [
  {
    id: 'trip-help',
    labelAr: 'استفسار عن رحلة',
    labelEn: 'Trip inquiry',
    starterAr: 'مرحباً، أحتاج مساعدة بخصوص رحلتي الحالية أو الأخيرة.',
    starterEn: 'Hello, I need help regarding my current or recent trip.',
  },
  {
    id: 'lost-item',
    labelAr: 'مفقودات داخل السيارة',
    labelEn: 'Lost item',
    starterAr: 'نسيت غرضاً شخصياً داخل السيارة وأحتاج التواصل مع الكابتن.',
    starterEn: 'I left a personal item in the vehicle and need to contact the captain.',
  },
  {
    id: 'wallet-payment',
    labelAr: 'الدفع والمحفظة',
    labelEn: 'Payment & wallet',
    starterAr: 'لدي استفسار حول رصيد المحفظة أو قيمة الأجرة.',
    starterEn: 'I have a question about my wallet balance or trip fare.',
  },
  {
    id: 'captain-support',
    labelAr: 'دعم الكباتن',
    labelEn: 'Captain support',
    starterAr: 'مرحباً، أحتاج مساعدة في حساب الكابتن أو استلام الطلبات.',
    starterEn: 'Hello, I need assistance with my captain account or trip dispatch.',
  },
];

export const ADMIN_QUICK_REPLIES: ReadonlyArray<{
  id: string;
  labelAr: string;
  labelEn: string;
  textAr: string;
  textEn: string;
}> = [
  {
    id: 'welcome',
    labelAr: 'ترحيب فوري',
    labelEn: 'Greeting',
    textAr: 'أهلاً بك في خدمة عملاء توصيلة! أنا معك الآن، كيف يمكنني مساعدتك؟',
    textEn: 'Welcome to Tawseela Customer Support! I am here with you—how can I help?',
  },
  {
    id: 'checking-trip',
    labelAr: 'مراجعة الرحلة',
    labelEn: 'Reviewing trip',
    textAr: 'جارٍ مراجعة تفاصيل رحلتك والتواصل مع الكابتن فوراً، سأعود إليك خلال لحظات.',
    textEn: 'We are reviewing your trip details and contacting the captain right away.',
  },
  {
    id: 'wallet-check',
    labelAr: 'فحص المحفظة',
    labelEn: 'Wallet review',
    textAr: 'تم فحص معاملات محفظتك، يرجى تأكيد رقم الرحلة أو المبلغ المطلوب مراجعته.',
    textEn: 'We checked your wallet transactions. Could you confirm the trip ID or amount?',
  },
  {
    id: 'resolved-closing',
    labelAr: 'تأكيد الحل',
    labelEn: 'Confirm resolution',
    textAr: 'سعداء بخدمتك! هل هناك أي شيء آخر يمكن لفريق توصيلة مساعدتك به اليوم؟',
    textEn: 'Happy to help! Is there anything else our Tawseela support team can assist you with?',
  },
];

export function isValidSupportId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= SUPPORT_CHAT_MAX_ID_LENGTH &&
    SUPPORT_CHAT_ID_REGEX.test(id)
  );
}

export function sanitizeSupportText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function validateSupportMessageInput(
  rawText: string,
  lang: StudioLanguage
): { ok: true; text: string } | { ok: false; error: string } {
  const cleaned = sanitizeSupportText(rawText, SUPPORT_CHAT_MAX_MESSAGE_LENGTH);
  if (cleaned.length === 0) {
    return {
      ok: false,
      error: lang === 'ar' ? 'يرجى كتابة رسالتك أولاً.' : 'Please type a message first.',
    };
  }
  if (rawText.trim().length > SUPPORT_CHAT_MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error:
        lang === 'ar'
          ? `الحد الأقصى للرسالة هو ${SUPPORT_CHAT_MAX_MESSAGE_LENGTH} حرفاً.`
          : `Message cannot exceed ${SUPPORT_CHAT_MAX_MESSAGE_LENGTH} characters.`,
    };
  }
  return { ok: true, text: cleaned };
}

export function sanitizeSupportThreadMeta(input: {
  id: string;
  customerUid?: string;
  customerName?: string;
  customerRole?: UserRole;
  customerPhone?: string;
  topic?: string;
}): {
  id: string;
  customerUid: string;
  customerName: string;
  customerRole: UserRole;
  customerPhone: string;
  topic: string;
} {
  const safeId = isValidSupportId(input.id)
    ? input.id
    : `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const safeUid = isValidSupportId(input.customerUid) ? input.customerUid : '';
  const safeName =
    sanitizeSupportText(input.customerName, SUPPORT_CHAT_MAX_NAME_LENGTH) || 'عميل توصيلة';
  const safeRole: UserRole = input.customerRole === 'captain' ? 'captain' : 'rider';
  const safePhone = sanitizeSupportText(input.customerPhone, SUPPORT_CHAT_MAX_PHONE_LENGTH);
  const safeTopic =
    sanitizeSupportText(input.topic, SUPPORT_CHAT_MAX_TOPIC_LENGTH) || 'استفسار عام';

  return {
    id: safeId,
    customerUid: safeUid,
    customerName: safeName.length >= 2 ? safeName : 'عميل توصيلة',
    customerRole: safeRole,
    customerPhone: safePhone,
    topic: safeTopic,
  };
}

export function createSupportMessageId(prefix = 'msg'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function createSupportThreadId(uid?: string): string {
  if (uid && isValidSupportId(uid)) {
    return `chat_${uid}`.slice(0, SUPPORT_CHAT_MAX_ID_LENGTH);
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `chat_guest_${Date.now()}_${rand}`.slice(0, SUPPORT_CHAT_MAX_ID_LENGTH);
}

/**
 * Idempotently merges incoming messages into an existing message list.
 * Protects against WebSocket reconnection races and duplicate server broadcasts.
 */
export function mergeMessagesIdempotent(
  existing: SupportChatMessage[],
  incoming: SupportChatMessage[]
): SupportChatMessage[] {
  const byId = new Map<string, SupportChatMessage>();

  for (const msg of existing) {
    if (!msg.id) continue;
    byId.set(msg.id, msg);
  }

  for (const msg of incoming) {
    if (!msg.id) continue;
    const prev = byId.get(msg.id);
    if (!prev) {
      byId.set(msg.id, msg);
    } else {
      // Confirmed server message upgrades optimistic 'sending' status
      byId.set(msg.id, {
        ...prev,
        ...msg,
        status: msg.status ?? (prev.status === 'sending' ? 'sent' : prev.status),
      });
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.createdAtMs !== b.createdAtMs) return a.createdAtMs - b.createdAtMs;
    return a.id.localeCompare(b.id);
  });
}

export function sortSupportThreads(threads: SupportChatThread[]): SupportChatThread[] {
  return [...threads].sort((a, b) => {
    // Prioritize open threads with unread messages, then newest activity
    if (a.status !== b.status) {
      return a.status === 'open' ? -1 : 1;
    }
    if (a.updatedAtMs !== b.updatedAtMs) {
      return b.updatedAtMs - a.updatedAtMs;
    }
    return b.id.localeCompare(a.id);
  });
}

export function filterSupportThreads(
  threads: SupportChatThread[],
  options: {
    statusFilter?: 'all' | SupportChatStatus;
    searchQuery?: string;
  }
): SupportChatThread[] {
  const statusFilter = options.statusFilter ?? 'all';
  const q = (options.searchQuery ?? '').trim().toLowerCase();

  return sortSupportThreads(threads).filter((thread) => {
    if (statusFilter !== 'all' && thread.status !== statusFilter) return false;
    if (!q) return true;
    return (
      thread.customerName.toLowerCase().includes(q) ||
      thread.customerPhone.toLowerCase().includes(q) ||
      thread.topic.toLowerCase().includes(q) ||
      thread.lastMessageText.toLowerCase().includes(q) ||
      thread.id.toLowerCase().includes(q)
    );
  });
}

export function countTotalUnreadForAdmin(threads: SupportChatThread[]): number {
  return threads.reduce((sum, thread) => {
    if (thread.status !== 'open') return sum;
    return sum + Math.max(0, Number(thread.unreadByAdmin) || 0);
  }, 0);
}

export interface ChatCursorPage<T> {
  items: T[];
  hasMore: boolean;
  nextCursor: string | null;
}

/**
 * Deterministic keyset/cursor pagination for chat messages (returns oldest-to-newest
 * slice ending right before `beforeMessageId`). Enforces Speed Rule 2 bounds.
 */
export function paginateMessagesBeforeCursor(
  sortedAscMessages: SupportChatMessage[],
  options: {
    limit?: number;
    beforeId?: string | null;
  } = {}
): ChatCursorPage<SupportChatMessage> {
  const safeLimit = clampPageSize(options.limit, SUPPORT_CHAT_DEFAULT_PAGE_SIZE);
  let endIndex = sortedAscMessages.length;

  if (options.beforeId) {
    const foundIdx = sortedAscMessages.findIndex((m) => m.id === options.beforeId);
    if (foundIdx >= 0) {
      endIndex = foundIdx;
    }
  }

  const startIndex = Math.max(0, endIndex - safeLimit);
  const items = sortedAscMessages.slice(startIndex, endIndex);
  const hasMore = startIndex > 0;
  const nextCursor = hasMore && items.length > 0 ? items[0].id : null;

  return { items, hasMore, nextCursor };
}

export function formatChatTime(timestampMs: number, lang: StudioLanguage): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) {
    return lang === 'ar' ? 'الآن' : 'Now';
  }
  try {
    return new Date(timestampMs).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function buildLastMessagePreview(
  text: string,
  senderRole: SupportChatSenderRole | null
): { preview: string; sender: SupportChatSenderRole | null } {
  return {
    preview: sanitizeSupportText(text, SUPPORT_CHAT_MAX_PREVIEW_LENGTH),
    sender: senderRole,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import type {
  StudioLanguage,
  SupportChatMessage,
  SupportChatStatus,
  SupportChatThread,
  UserProfile,
} from '../types/tawseela.ts';
import {
  SUPPORT_CHAT_DEFAULT_PAGE_SIZE,
  countTotalUnreadForAdmin,
  createSupportMessageId,
  createSupportThreadId,
  mergeMessagesIdempotent,
  sortSupportThreads,
  validateSupportMessageInput,
} from '../utils/supportChat.ts';
import {
  canWriteVerifiedProfile,
  fetchSupportMessagesPageFromFirestore,
  persistSupportMessageToFirestore,
} from '../firebase.ts';
import { resolveSocketEndpointUrl } from '../services/api.ts';

const STORAGE_CHAT_THREAD_ID_KEY = 'tawseela_support_chat_thread_id_v1';
const STORAGE_CHAT_SECRET_KEY = 'tawseela_support_chat_secret_v1';

function getSupportChatWsUrl(): string {
  return resolveSocketEndpointUrl('/ws/support-chat');
}

function getOrCreateClientSecret(): string {
  try {
    const existing = localStorage.getItem(STORAGE_CHAT_SECRET_KEY);
    if (existing && existing.length >= 16) return existing;
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const secret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(STORAGE_CHAT_SECRET_KEY, secret);
    return secret;
  } catch {
    return `sec_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function getOrCreateCustomerThreadId(uid?: string): string {
  if (uid) return createSupportThreadId(uid);
  try {
    const existing = localStorage.getItem(STORAGE_CHAT_THREAD_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,128}$/.test(existing)) return existing;
    const fresh = createSupportThreadId();
    localStorage.setItem(STORAGE_CHAT_THREAD_ID_KEY, fresh);
    return fresh;
  } catch {
    return createSupportThreadId();
  }
}

export interface CustomerSupportChatApi {
  threadId: string;
  thread: SupportChatThread | null;
  messages: SupportChatMessage[];
  topic: string;
  setTopic: (topic: string) => void;
  wsConnected: boolean;
  isLoading: boolean;
  connectionError: string | null;
  isSending: boolean;
  agentTyping: boolean;
  onlineAgentsCount: number;
  unreadCount: number;
  hasMoreMessages: boolean;
  loadingOlder: boolean;
  sendMessage: (text: string, topicOverride?: string) => Promise<{ ok: boolean; error?: string }>;
  loadOlderMessages: () => Promise<void>;
  notifyTyping: (isTyping: boolean) => void;
  markAsRead: () => void;
  startNewConversation: () => void;
  retryConnection: () => void;
}

export interface AdminSupportChatApi {
  wsConnected: boolean;
  isLoading: boolean;
  connectionError: string | null;
  threads: SupportChatThread[];
  selectedThreadId: string | null;
  selectedThread: SupportChatThread | null;
  messagesByThread: Record<string, SupportChatMessage[]>;
  hasMoreByThread: Record<string, boolean>;
  loadingOlder: boolean;
  isSending: boolean;
  totalUnread: number;
  onlineAgentsCount: number;
  selectThread: (threadId: string) => void;
  sendReply: (threadId: string, text: string) => Promise<{ ok: boolean; error?: string }>;
  updateThreadStatus: (threadId: string, status: SupportChatStatus) => void;
  notifyTyping: (threadId: string, isTyping: boolean) => void;
  loadOlderMessages: (threadId: string) => Promise<void>;
  retryConnection: () => void;
}

interface UseSupportChatParams {
  lang: StudioLanguage;
  profile: UserProfile;
  firebaseUser: FirebaseUser | null;
  isAdminPortal: boolean;
  onCustomerReceiveAgentReply?: (message: SupportChatMessage) => void;
  onAdminReceiveCustomerMessage?: (
    thread: SupportChatThread,
    message: SupportChatMessage
  ) => void;
}

export function useSupportChat({
  lang,
  profile,
  firebaseUser,
  isAdminPortal,
  onCustomerReceiveAgentReply,
  onAdminReceiveCustomerMessage,
}: UseSupportChatParams): {
  customerChat: CustomerSupportChatApi;
  adminChat: AdminSupportChatApi;
} {
  const clientSecretRef = useRef<string>(getOrCreateClientSecret());
  const [threadId, setThreadId] = useState<string>(() =>
    getOrCreateCustomerThreadId(firebaseUser?.uid)
  );
  const [topic, setTopic] = useState<string>(
    lang === 'ar' ? 'استفسار عن رحلة' : 'Trip inquiry'
  );

  // Sync thread ID when a Firebase user signs in
  useEffect(() => {
    if (firebaseUser?.uid) {
      setThreadId(createSupportThreadId(firebaseUser.uid));
    }
  }, [firebaseUser?.uid]);

  // Customer state
  const [customerWsConnected, setCustomerWsConnected] = useState(false);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [customerError, setCustomerError] = useState<string | null>(null);
  const [customerThread, setCustomerThread] = useState<SupportChatThread | null>(null);
  const [customerMessages, setCustomerMessages] = useState<SupportChatMessage[]>([]);
  const [customerHasMore, setCustomerHasMore] = useState(false);
  const [customerNextCursor, setCustomerNextCursor] = useState<string | null>(null);
  const [customerLoadingOlder, setCustomerLoadingOlder] = useState(false);
  const [customerSending, setCustomerSending] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  const [onlineAgentsCount, setOnlineAgentsCount] = useState(0);
  const [customerReconnectNonce, setCustomerReconnectNonce] = useState(0);

  // Admin state
  const [adminWsConnected, setAdminWsConnected] = useState(false);
  const [adminLoading, setAdminLoading] = useState(true);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminThreads, setAdminThreads] = useState<SupportChatThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [messagesByThread, setMessagesByThread] = useState<
    Record<string, SupportChatMessage[]>
  >({});
  const [hasMoreByThread, setHasMoreByThread] = useState<Record<string, boolean>>({});
  const [cursorByThread, setCursorByThread] = useState<Record<string, string | null>>({});
  const [adminLoadingOlder, setAdminLoadingOlder] = useState(false);
  const [adminSending, setAdminSending] = useState(false);
  const [adminReconnectNonce, setAdminReconnectNonce] = useState(0);

  // Stable refs
  const customerWsRef = useRef<WebSocket | null>(null);
  const adminWsRef = useRef<WebSocket | null>(null);
  const adminTokenRef = useRef<string>('');
  const pendingCustomerQueueRef = useRef<Array<{ messageId: string; text: string; topic: string }>>(
    []
  );
  const selectedThreadIdRef = useRef<string | null>(selectedThreadId);
  selectedThreadIdRef.current = selectedThreadId;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const topicRef = useRef(topic);
  topicRef.current = topic;
  const onCustomerReplyRef = useRef(onCustomerReceiveAgentReply);
  onCustomerReplyRef.current = onCustomerReceiveAgentReply;
  const onAdminMsgRef = useRef(onAdminReceiveCustomerMessage);
  onAdminMsgRef.current = onAdminReceiveCustomerMessage;

  // Hydrate customer chat from Firestore when verified user signs in
  useEffect(() => {
    if (!firebaseUser || !canWriteVerifiedProfile(firebaseUser)) return;
    let cancelled = false;
    void fetchSupportMessagesPageFromFirestore(
      threadId,
      firebaseUser.uid,
      SUPPORT_CHAT_DEFAULT_PAGE_SIZE
    )
      .then((persisted) => {
        if (cancelled || persisted.length === 0) return;
        setCustomerMessages((prev) =>
          mergeMessagesIdempotent(
            prev,
            persisted.map((m) => ({ ...m, status: 'sent' as const }))
          )
        );
      })
      .catch(() => {
        // Firestore thread may not exist yet; live WS handles fresh sessions cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [firebaseUser, threadId]);

  // 1. Customer WebSocket connection (active while in Rider/Captain app)
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: number | null = null;
    let backoffMs = 1500;

    setCustomerLoading(true);
    setCustomerError(null);

    const connectCustomer = () => {
      if (closedByCleanup) return;
      const ws = new WebSocket(getSupportChatWsUrl());
      customerWsRef.current = ws;

      ws.onopen = () => {
        if (closedByCleanup) return;
        backoffMs = 1500;
        setCustomerWsConnected(true);
        setCustomerError(null);

        const p = profileRef.current;
        ws.send(
          JSON.stringify({
            type: 'customer:join',
            threadId,
            clientSecret: clientSecretRef.current,
            customerName: p.name,
            customerRole: p.role,
            customerPhone: p.phone,
            customerUid: firebaseUserRef.current?.uid,
            topic: topicRef.current,
          })
        );

        // Flush any queued messages sent during a brief disconnect
        if (pendingCustomerQueueRef.current.length > 0) {
          const queued = pendingCustomerQueueRef.current.splice(0);
          for (const item of queued) {
            ws.send(
              JSON.stringify({
                type: 'message:send',
                threadId,
                messageId: item.messageId,
                text: item.text,
                topic: item.topic,
              })
            );
          }
        }
      };

      ws.onmessage = (event) => {
        if (closedByCleanup) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'customer:init') {
          setCustomerLoading(false);
          setOnlineAgentsCount(Number(msg.onlineAgentsCount) || 0);
          const nextThread = (msg.thread as SupportChatThread | null) ?? null;
          setCustomerThread(nextThread);
          if (nextThread?.topic) {
            setTopic(nextThread.topic);
          }
          const incoming = Array.isArray(msg.messages)
            ? (msg.messages as SupportChatMessage[])
            : [];
          setCustomerMessages((prev) => mergeMessagesIdempotent(prev, incoming));
          setCustomerHasMore(Boolean(msg.hasMoreMessages));
          setCustomerNextCursor(typeof msg.nextCursor === 'string' ? msg.nextCursor : null);
          return;
        }

        if (msg.type === 'message:new' && msg.message) {
          const incomingMsg = msg.message as SupportChatMessage;
          if (incomingMsg.threadId !== threadId) return;
          if (msg.thread) {
            setCustomerThread(msg.thread as SupportChatThread);
          }
          setCustomerMessages((prev) => mergeMessagesIdempotent(prev, [incomingMsg]));
          setCustomerSending(false);
          if (incomingMsg.senderRole === 'agent') {
            setAgentTyping(false);
            onCustomerReplyRef.current?.(incomingMsg);
          }
          return;
        }

        if (msg.type === 'thread:updated' && msg.thread) {
          const updated = msg.thread as SupportChatThread;
          if (updated.id === threadId) {
            setCustomerThread(updated);
          }
          return;
        }

        if (msg.type === 'typing:update' && msg.threadId === threadId && msg.role === 'agent') {
          setAgentTyping(Boolean(msg.isTyping));
          return;
        }

        if (msg.type === 'agent:presence') {
          setOnlineAgentsCount(Number(msg.onlineAgentsCount) || 0);
          return;
        }

        if (msg.type === 'error' && msg.code === 'thread-forbidden') {
          // Rotate to a clean guest thread if a stale local ID conflicted
          const fresh = createSupportThreadId(firebaseUserRef.current?.uid);
          try {
            localStorage.setItem(STORAGE_CHAT_THREAD_ID_KEY, fresh);
          } catch {
            // ignore
          }
          setThreadId(fresh);
        }
      };

      ws.onerror = () => {
        if (closedByCleanup) return;
        setCustomerError(
          lang === 'ar'
            ? 'تعذر الاتصال بخدمة الشات المباشر. جارٍ إعادة المحاولة...'
            : 'Unable to reach live support chat. Reconnecting...'
        );
      };

      ws.onclose = () => {
        if (closedByCleanup) return;
        setCustomerWsConnected(false);
        setCustomerLoading(false);
        reconnectTimer = window.setTimeout(() => {
          backoffMs = Math.min(10000, backoffMs * 1.5);
          connectCustomer();
        }, backoffMs);
      };
    };

    connectCustomer();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (customerWsRef.current) {
        customerWsRef.current.close();
        customerWsRef.current = null;
      }
    };
  }, [threadId, customerReconnectNonce, lang]);

  // 2. Admin Support Desk WebSocket (connected when in Admin Portal)
  useEffect(() => {
    if (!isAdminPortal) {
      setAdminWsConnected(false);
      return;
    }

    let closedByCleanup = false;
    let reconnectTimer: number | null = null;
    let backoffMs = 1500;

    setAdminLoading(true);
    setAdminError(null);

    const connectAdmin = () => {
      if (closedByCleanup) return;
      const ws = new WebSocket(getSupportChatWsUrl());
      adminWsRef.current = ws;

      ws.onopen = async () => {
        if (closedByCleanup) return;
        let token = '';
        try {
          const resp = await fetch('/api/support-chat/token', {
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (resp.ok) {
            const body = (await resp.json()) as { token?: string };
            token = typeof body.token === 'string' ? body.token : '';
          }
        } catch {
          token = '';
        }
        adminTokenRef.current = token;
        if (closedByCleanup || ws.readyState !== WebSocket.OPEN) return;
        backoffMs = 1500;
        setAdminWsConnected(true);
        setAdminError(null);
        ws.send(JSON.stringify({ type: 'agent:join', token }));
        if (selectedThreadIdRef.current) {
          ws.send(
            JSON.stringify({
              type: 'agent:select-thread',
              threadId: selectedThreadIdRef.current,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        if (closedByCleanup) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'agent:init') {
          setAdminLoading(false);
          const list = Array.isArray(msg.threads)
            ? sortSupportThreads(msg.threads as SupportChatThread[])
            : [];
          setAdminThreads(list);
          setOnlineAgentsCount(Number(msg.onlineAgentsCount) || 1);
          if (!selectedThreadIdRef.current && list.length > 0) {
            const firstId = list[0].id;
            setSelectedThreadId(firstId);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'agent:select-thread', threadId: firstId }));
            }
          }
          return;
        }

        if (msg.type === 'thread:messages' && msg.thread) {
          const t = msg.thread as SupportChatThread;
          const msgs = Array.isArray(msg.messages) ? (msg.messages as SupportChatMessage[]) : [];
          setMessagesByThread((prev) => ({
            ...prev,
            [t.id]: mergeMessagesIdempotent(prev[t.id] ?? [], msgs),
          }));
          setHasMoreByThread((prev) => ({ ...prev, [t.id]: Boolean(msg.hasMoreMessages) }));
          setCursorByThread((prev) => ({
            ...prev,
            [t.id]: typeof msg.nextCursor === 'string' ? msg.nextCursor : null,
          }));
          return;
        }

        if (msg.type === 'message:new' && msg.message && msg.thread) {
          const t = msg.thread as SupportChatThread;
          const m = msg.message as SupportChatMessage;
          setAdminThreads((prev) => {
            const without = prev.filter((item) => item.id !== t.id);
            return sortSupportThreads([t, ...without]);
          });
          setMessagesByThread((prev) => ({
            ...prev,
            [t.id]: mergeMessagesIdempotent(prev[t.id] ?? [], [m]),
          }));
          setAdminSending(false);
          if (m.senderRole === 'customer') {
            onAdminMsgRef.current?.(t, m);
            if (selectedThreadIdRef.current === t.id && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'thread:read', threadId: t.id }));
            }
          }
          return;
        }

        if (msg.type === 'thread:updated' && msg.thread) {
          const t = msg.thread as SupportChatThread;
          setAdminThreads((prev) => {
            const without = prev.filter((item) => item.id !== t.id);
            return sortSupportThreads([t, ...without]);
          });
          return;
        }

        if (msg.type === 'typing:update' && msg.role === 'customer') {
          const tid = String(msg.threadId || '');
          const isTyping = Boolean(msg.isTyping);
          setAdminThreads((prev) =>
            prev.map((item) => (item.id === tid ? { ...item, customerTyping: isTyping } : item))
          );
          return;
        }

        if (msg.type === 'agent:presence') {
          setOnlineAgentsCount(Number(msg.onlineAgentsCount) || 0);
        }
      };

      ws.onerror = () => {
        if (closedByCleanup) return;
        setAdminError(
          lang === 'ar'
            ? 'انقطع الاتصال بخادم محادثات الدعم. جارٍ إعادة الاتصال...'
            : 'Support chat server connection lost. Reconnecting...'
        );
      };

      ws.onclose = () => {
        if (closedByCleanup) return;
        setAdminWsConnected(false);
        setAdminLoading(false);
        reconnectTimer = window.setTimeout(() => {
          backoffMs = Math.min(10000, backoffMs * 1.5);
          connectAdmin();
        }, backoffMs);
      };
    };

    connectAdmin();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (adminWsRef.current) {
        adminWsRef.current.close();
        adminWsRef.current = null;
      }
    };
  }, [isAdminPortal, adminReconnectNonce, lang]);

  // Customer actions
  const sendCustomerMessage = useCallback(
    async (rawText: string, topicOverride?: string) => {
      if (customerSending) return { ok: false };
      const check = validateSupportMessageInput(rawText, lang);
      if (!check.ok) {
        return { ok: false, error: check.error };
      }

      const activeTopic = topicOverride || topicRef.current;
      if (topicOverride) setTopic(topicOverride);

      const messageId = createSupportMessageId('cmsg');
      const now = Date.now();
      const optimisticMsg: SupportChatMessage = {
        id: messageId,
        threadId,
        senderRole: 'customer',
        senderName: profileRef.current.name,
        senderUid: firebaseUserRef.current?.uid,
        text: check.text,
        createdAtMs: now,
        status: 'sending',
      };

      setCustomerSending(true);
      setCustomerMessages((prev) => mergeMessagesIdempotent(prev, [optimisticMsg]));

      const ws = customerWsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'message:send',
            threadId,
            messageId,
            text: check.text,
            topic: activeTopic,
          })
        );
      } else {
        pendingCustomerQueueRef.current.push({
          messageId,
          text: check.text,
          topic: activeTopic,
        });
      }

      // Mirror to Firestore when verified Firebase user is signed in
      const fbUser = firebaseUserRef.current;
      if (fbUser && canWriteVerifiedProfile(fbUser)) {
        void persistSupportMessageToFirestore(fbUser, {
          threadId,
          messageId,
          customerUid: fbUser.uid,
          customerName: profileRef.current.name,
          customerRole: profileRef.current.role,
          customerPhone: profileRef.current.phone,
          topic: activeTopic,
          senderRole: 'customer',
          senderName: profileRef.current.name,
          text: check.text,
        }).catch(() => {
          // Live WebSocket already delivered the message; Firestore error logged by handleFirestoreError
        });
      }

      window.setTimeout(() => setCustomerSending(false), 300);
      return { ok: true };
    },
    [customerSending, lang, threadId]
  );

  const loadOlderCustomerMessages = useCallback(async () => {
    if (customerLoadingOlder || !customerHasMore || !customerNextCursor) return;
    setCustomerLoadingOlder(true);
    try {
      const resp = await fetch(
        `/api/support-chat/threads/${encodeURIComponent(threadId)}/messages?limit=${SUPPORT_CHAT_DEFAULT_PAGE_SIZE}&before=${encodeURIComponent(customerNextCursor)}`,
        {
          headers: { 'x-chat-secret': clientSecretRef.current },
          cache: 'no-store',
        }
      );
      if (resp.ok) {
        const body = (await resp.json()) as {
          messages: SupportChatMessage[];
          hasMore: boolean;
          nextCursor: string | null;
        };
        setCustomerMessages((prev) => mergeMessagesIdempotent(prev, body.messages ?? []));
        setCustomerHasMore(Boolean(body.hasMore));
        setCustomerNextCursor(body.nextCursor ?? null);
      }
    } finally {
      setCustomerLoadingOlder(false);
    }
  }, [customerHasMore, customerLoadingOlder, customerNextCursor, threadId]);

  const notifyCustomerTyping = useCallback(
    (isTyping: boolean) => {
      const ws = customerWsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'typing:update', threadId, isTyping }));
      }
    },
    [threadId]
  );

  const markCustomerRead = useCallback(() => {
    const ws = customerWsRef.current;
    setCustomerThread((prev) => (prev ? { ...prev, unreadByCustomer: 0 } : prev));
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'thread:read', threadId }));
    }
  }, [threadId]);

  const startNewConversation = useCallback(() => {
    const freshId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      localStorage.setItem(STORAGE_CHAT_THREAD_ID_KEY, freshId);
    } catch {
      // ignore
    }
    setCustomerMessages([]);
    setCustomerThread(null);
    setCustomerHasMore(false);
    setCustomerNextCursor(null);
    setAgentTyping(false);
    setThreadId(freshId);
  }, []);

  const retryCustomerConnection = useCallback(() => {
    setCustomerReconnectNonce((n) => n + 1);
  }, []);

  // Admin actions
  const selectAdminThread = useCallback((tid: string) => {
    setSelectedThreadId(tid);
    const ws = adminWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'agent:select-thread', threadId: tid }));
    }
  }, []);

  const sendAdminReply = useCallback(
    async (tid: string, rawText: string) => {
      if (adminSending) return { ok: false };
      const check = validateSupportMessageInput(rawText, lang);
      if (!check.ok) return { ok: false, error: check.error };

      const messageId = createSupportMessageId('amsg');
      const now = Date.now();
      const agentName = lang === 'ar' ? 'خدمة عملاء توصيلة' : 'Tawseela Support';
      const optimisticMsg: SupportChatMessage = {
        id: messageId,
        threadId: tid,
        senderRole: 'agent',
        senderName: agentName,
        text: check.text,
        createdAtMs: now,
        status: 'sending',
      };

      setAdminSending(true);
      setMessagesByThread((prev) => ({
        ...prev,
        [tid]: mergeMessagesIdempotent(prev[tid] ?? [], [optimisticMsg]),
      }));

      const ws = adminWsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'message:send',
            threadId: tid,
            messageId,
            text: check.text,
            senderName: agentName,
          })
        );
      }

      const targetThread = adminThreads.find((t) => t.id === tid);
      const fbUser = firebaseUserRef.current;
      if (fbUser && canWriteVerifiedProfile(fbUser) && targetThread?.customerUid) {
        void persistSupportMessageToFirestore(fbUser, {
          threadId: tid,
          messageId,
          customerUid: targetThread.customerUid,
          customerName: targetThread.customerName,
          customerRole: targetThread.customerRole,
          customerPhone: targetThread.customerPhone,
          topic: targetThread.topic,
          senderRole: 'agent',
          senderName: agentName,
          text: check.text,
        }).catch(() => undefined);
      }

      window.setTimeout(() => setAdminSending(false), 300);
      return { ok: true };
    },
    [adminSending, adminThreads, lang]
  );

  const updateAdminThreadStatus = useCallback((tid: string, status: SupportChatStatus) => {
    const ws = adminWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'thread:status', threadId: tid, status }));
    }
  }, []);

  const notifyAdminTyping = useCallback((tid: string, isTyping: boolean) => {
    const ws = adminWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'typing:update', threadId: tid, isTyping }));
    }
  }, []);

  const loadOlderAdminMessages = useCallback(
    async (tid: string) => {
      const cursor = cursorByThread[tid];
      if (adminLoadingOlder || !hasMoreByThread[tid] || !cursor) return;
      setAdminLoadingOlder(true);
      try {
        const resp = await fetch(
          `/api/support-chat/threads/${encodeURIComponent(tid)}/messages?limit=${SUPPORT_CHAT_DEFAULT_PAGE_SIZE}&before=${encodeURIComponent(cursor)}`,
          {
            headers: { Authorization: `Bearer ${adminTokenRef.current}` },
            cache: 'no-store',
          }
        );
        if (resp.ok) {
          const body = (await resp.json()) as {
            messages: SupportChatMessage[];
            hasMore: boolean;
            nextCursor: string | null;
          };
          setMessagesByThread((prev) => ({
            ...prev,
            [tid]: mergeMessagesIdempotent(prev[tid] ?? [], body.messages ?? []),
          }));
          setHasMoreByThread((prev) => ({ ...prev, [tid]: Boolean(body.hasMore) }));
          setCursorByThread((prev) => ({ ...prev, [tid]: body.nextCursor ?? null }));
        }
      } finally {
        setAdminLoadingOlder(false);
      }
    },
    [adminLoadingOlder, cursorByThread, hasMoreByThread]
  );

  const retryAdminConnection = useCallback(() => {
    setAdminReconnectNonce((n) => n + 1);
  }, []);

  const selectedThread = useMemo(
    () => adminThreads.find((t) => t.id === selectedThreadId) ?? null,
    [adminThreads, selectedThreadId]
  );

  const totalAdminUnread = useMemo(() => countTotalUnreadForAdmin(adminThreads), [adminThreads]);

  return {
    customerChat: {
      threadId,
      thread: customerThread,
      messages: customerMessages,
      topic,
      setTopic,
      wsConnected: customerWsConnected,
      isLoading: customerLoading,
      connectionError: customerError,
      isSending: customerSending,
      agentTyping,
      onlineAgentsCount,
      unreadCount: customerThread?.unreadByCustomer ?? 0,
      hasMoreMessages: customerHasMore,
      loadingOlder: customerLoadingOlder,
      sendMessage: sendCustomerMessage,
      loadOlderMessages: loadOlderCustomerMessages,
      notifyTyping: notifyCustomerTyping,
      markAsRead: markCustomerRead,
      startNewConversation,
      retryConnection: retryCustomerConnection,
    },
    adminChat: {
      wsConnected: adminWsConnected,
      isLoading: adminLoading,
      connectionError: adminError,
      threads: adminThreads,
      selectedThreadId,
      selectedThread,
      messagesByThread,
      hasMoreByThread,
      loadingOlder: adminLoadingOlder,
      isSending: adminSending,
      totalUnread: totalAdminUnread,
      onlineAgentsCount,
      selectThread: selectAdminThread,
      sendReply: sendAdminReply,
      updateThreadStatus: updateAdminThreadStatus,
      notifyTyping: notifyAdminTyping,
      loadOlderMessages: loadOlderAdminMessages,
      retryConnection: retryAdminConnection,
    },
  };
}

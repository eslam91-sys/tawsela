import crypto from 'node:crypto';
import type http from 'node:http';
import type express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  SupportChatMessage,
  SupportChatStatus,
  SupportChatThread,
  UserRole,
} from '../src/types/tawseela.ts';
import {
  SUPPORT_CHAT_MAX_MESSAGE_LENGTH,
  SUPPORT_CHAT_MAX_NAME_LENGTH,
  SUPPORT_CHAT_MAX_PHONE_LENGTH,
  SUPPORT_CHAT_MAX_PREVIEW_LENGTH,
  SUPPORT_CHAT_MAX_TOPIC_LENGTH,
  createSupportMessageId,
  isValidSupportId,
  paginateMessagesBeforeCursor,
  sanitizeSupportText,
  sortSupportThreads,
} from '../src/utils/supportChat.ts';
import { clampPageSize, DEFAULT_PAGE_SIZE } from '../src/utils/performance.ts';

interface StoredSupportThread {
  thread: SupportChatThread;
  clientSecret: string;
  messages: SupportChatMessage[];
}

interface SupportSocketMeta {
  role: 'unknown' | 'customer' | 'agent';
  threadId?: string;
  clientSecret?: string;
  customerName?: string;
  customerRole?: UserRole;
  customerPhone?: string;
  customerUid?: string;
  topic?: string;
}

export interface SupportChatHubDeps {
  isAllowedOrigin: (
    originHeader: string | undefined,
    headers: http.IncomingHttpHeaders
  ) => boolean;
  issueAdminToken: () => { token: string; expiresAt: number };
  verifyAdminToken: (token: unknown) => boolean;
  extractBearerToken: (authHeader: string | undefined) => string;
}

const MAX_CHAT_THREADS = 300;
const MAX_MESSAGES_PER_THREAD = 200;
const MAX_SUPPORT_WS_CLIENTS = 500;

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function timingSafeMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function buildSeedThreads(): Map<string, StoredSupportThread> {
  const now = Date.now();
  const seedId = 'chat_seed_karim';
  const msg1: SupportChatMessage = {
    id: 'msg_seed_01',
    threadId: seedId,
    senderRole: 'customer',
    senderName: 'كريم محمود',
    text: 'مرحباً فريق توصيلة، لاحظت فرقاً بسيطاً في حساب أجرة رحلتي الأخيرة من المعادي إلى التجمع الخامس، هل يمكن مراجعتها؟',
    createdAtMs: now - 12 * 60 * 1000,
    status: 'sent',
  };

  const seedThread: SupportChatThread = {
    id: seedId,
    customerName: 'كريم محمود',
    customerRole: 'rider',
    customerPhone: '+20 100 542 8891',
    topic: 'الدفع والمحفظة',
    status: 'open',
    createdAtMs: now - 12 * 60 * 1000,
    updatedAtMs: now - 12 * 60 * 1000,
    lastMessageText: msg1.text.slice(0, SUPPORT_CHAT_MAX_PREVIEW_LENGTH),
    lastMessageSender: 'customer',
    unreadByAdmin: 1,
    unreadByCustomer: 0,
    customerOnline: false,
    customerTyping: false,
    agentTyping: false,
  };

  const map = new Map<string, StoredSupportThread>();
  map.set(seedId, {
    thread: seedThread,
    clientSecret: crypto.randomBytes(16).toString('hex'),
    messages: [msg1],
  });
  return map;
}

export function createSupportChatHub(
  app: express.Express,
  deps: SupportChatHubDeps
): {
  wss: WebSocketServer;
  canAcceptUpgrade: () => boolean;
} {
  const threads = buildSeedThreads();
  const socketMeta = new Map<WebSocket, SupportSocketMeta>();

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 64 * 1024, // 64 KB max chat frame
  });

  const getOnlineAgentsCount = (): number => {
    let count = 0;
    socketMeta.forEach((meta, ws) => {
      if (meta.role === 'agent' && ws.readyState === WebSocket.OPEN) {
        count += 1;
      }
    });
    return count;
  };

  const isCustomerConnected = (threadId: string): boolean => {
    let connected = false;
    socketMeta.forEach((meta, ws) => {
      if (
        meta.role === 'customer' &&
        meta.threadId === threadId &&
        ws.readyState === WebSocket.OPEN
      ) {
        connected = true;
      }
    });
    return connected;
  };

  const getSortedThreadList = (): SupportChatThread[] => {
    const list: SupportChatThread[] = [];
    threads.forEach((entry) => {
      list.push({
        ...entry.thread,
        customerOnline: isCustomerConnected(entry.thread.id),
      });
    });
    return sortSupportThreads(list);
  };

  const broadcastToAgents = (payload: unknown): void => {
    socketMeta.forEach((meta, ws) => {
      if (meta.role === 'agent' && ws.readyState === WebSocket.OPEN) {
        sendJson(ws, payload);
      }
    });
  };

  const broadcastToThreadCustomers = (threadId: string, payload: unknown): void => {
    socketMeta.forEach((meta, ws) => {
      if (
        meta.role === 'customer' &&
        meta.threadId === threadId &&
        ws.readyState === WebSocket.OPEN
      ) {
        sendJson(ws, payload);
      }
    });
  };

  const broadcastAgentPresence = (): void => {
    const onlineAgentsCount = getOnlineAgentsCount();
    socketMeta.forEach((meta, ws) => {
      if (ws.readyState === WebSocket.OPEN && (meta.role === 'customer' || meta.role === 'agent')) {
        sendJson(ws, {
          type: 'agent:presence',
          onlineAgentsCount,
        });
      }
    });
  };

  // Same-origin signed token endpoint for Admin Support Desk (NEVER cached)
  app.get('/api/support-chat/token', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (
      !deps.isAllowedOrigin(req.headers.origin, req.headers) ||
      (secFetchSite &&
        secFetchSite !== 'same-origin' &&
        secFetchSite !== 'same-site' &&
        secFetchSite !== 'none')
    ) {
      res.status(403).json({ error: 'Cross-origin support token requests are not allowed.' });
      return;
    }
    const { token, expiresAt } = deps.issueAdminToken();
    res.json({ token, expiresAt });
  });

  // Paginated threads endpoint for Admin Support Desk (requires Bearer token; NEVER cached)
  app.get('/api/support-chat/threads', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    const token = deps.extractBearerToken(req.headers.authorization);
    if (!deps.verifyAdminToken(token)) {
      res.status(401).json({ error: 'Authentication required to list support threads.' });
      return;
    }
    const safeLimit = clampPageSize(Number(req.query.limit), DEFAULT_PAGE_SIZE);
    const all = getSortedThreadList();
    const slice = all.slice(0, safeLimit);
    res.json({
      threads: slice,
      total: all.length,
      onlineAgentsCount: getOnlineAgentsCount(),
    });
  });

  // Cursor-paginated messages endpoint (Admin Bearer OR Customer x-chat-secret)
  app.get('/api/support-chat/threads/:threadId/messages', (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    const threadId = req.params.threadId;
    if (!isValidSupportId(threadId)) {
      res.status(400).json({ error: 'Invalid thread identifier.' });
      return;
    }

    const entry = threads.get(threadId);
    const token = deps.extractBearerToken(req.headers.authorization);
    const isAdmin = deps.verifyAdminToken(token);
    const headerSecret =
      typeof req.headers['x-chat-secret'] === 'string' ? req.headers['x-chat-secret'] : '';

    if (!entry) {
      if (!isAdmin && !headerSecret) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      res.json({ messages: [], hasMore: false, nextCursor: null });
      return;
    }

    const isOwner = timingSafeMatch(entry.clientSecret, headerSecret);
    if (!isAdmin && !isOwner) {
      res.status(403).json({ error: 'Not authorized to inspect this support thread.' });
      return;
    }

    const pageLimit = clampPageSize(Number(req.query.limit), DEFAULT_PAGE_SIZE);
    const beforeId = typeof req.query.before === 'string' ? req.query.before : null;
    const page = paginateMessagesBeforeCursor(entry.messages, {
      limit: pageLimit,
      beforeId,
    });
    res.json({
      messages: page.items,
      hasMore: page.hasMore,
      nextCursor: page.nextCursor,
    });
  });

  wss.on('connection', (ws) => {
    socketMeta.set(ws, { role: 'unknown' });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      const meta = socketMeta.get(ws);
      if (!meta) return;

      // 1. Support Agent joins Admin Support Desk
      if (type === 'agent:join') {
        if (!deps.verifyAdminToken(msg.token)) {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        meta.role = 'agent';
        sendJson(ws, {
          type: 'agent:init',
          threads: getSortedThreadList(),
          onlineAgentsCount: getOnlineAgentsCount(),
        });
        broadcastAgentPresence();
        return;
      }

      // 2. Customer (Rider or Captain) joins their own thread
      if (type === 'customer:join') {
        const threadId = typeof msg.threadId === 'string' ? msg.threadId.trim() : '';
        const clientSecret = typeof msg.clientSecret === 'string' ? msg.clientSecret.trim() : '';
        if (!isValidSupportId(threadId) || clientSecret.length < 8 || clientSecret.length > 128) {
          sendJson(ws, { type: 'error', code: 'invalid-session' });
          return;
        }

        const existing = threads.get(threadId);
        if (existing && !timingSafeMatch(existing.clientSecret, clientSecret)) {
          sendJson(ws, { type: 'error', code: 'thread-forbidden' });
          return;
        }

        const customerName =
          sanitizeSupportText(msg.customerName, SUPPORT_CHAT_MAX_NAME_LENGTH) || 'عميل توصيلة';
        const customerRole: UserRole = msg.customerRole === 'captain' ? 'captain' : 'rider';
        const customerPhone = sanitizeSupportText(msg.customerPhone, SUPPORT_CHAT_MAX_PHONE_LENGTH);
        const customerUid = isValidSupportId(msg.customerUid) ? msg.customerUid : undefined;
        const topic =
          sanitizeSupportText(msg.topic, SUPPORT_CHAT_MAX_TOPIC_LENGTH) || 'استفسار عام';

        meta.role = 'customer';
        meta.threadId = threadId;
        meta.clientSecret = clientSecret;
        meta.customerName = customerName;
        meta.customerRole = customerRole;
        meta.customerPhone = customerPhone;
        meta.customerUid = customerUid;
        meta.topic = topic;

        if (existing) {
          existing.thread.customerName = customerName;
          existing.thread.customerRole = customerRole;
          if (customerPhone) existing.thread.customerPhone = customerPhone;
          if (customerUid) existing.thread.customerUid = customerUid;
          existing.thread.customerOnline = true;
          const page = paginateMessagesBeforeCursor(existing.messages, {
            limit: DEFAULT_PAGE_SIZE,
          });
          sendJson(ws, {
            type: 'customer:init',
            thread: existing.thread,
            messages: page.items,
            hasMoreMessages: page.hasMore,
            nextCursor: page.nextCursor,
            onlineAgentsCount: getOnlineAgentsCount(),
          });
          broadcastToAgents({
            type: 'thread:updated',
            thread: existing.thread,
          });
        } else {
          sendJson(ws, {
            type: 'customer:init',
            thread: null,
            messages: [],
            hasMoreMessages: false,
            nextCursor: null,
            onlineAgentsCount: getOnlineAgentsCount(),
          });
        }
        return;
      }

      // 3. Support Agent opens a specific thread to load its recent messages
      if (type === 'agent:select-thread') {
        if (meta.role !== 'agent') {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        const threadId = typeof msg.threadId === 'string' ? msg.threadId.trim() : '';
        if (!isValidSupportId(threadId)) return;
        const entry = threads.get(threadId);
        if (!entry) return;

        entry.thread.unreadByAdmin = 0;
        const threadSnapshot: SupportChatThread = {
          ...entry.thread,
          customerOnline: isCustomerConnected(threadId),
        };
        const page = paginateMessagesBeforeCursor(entry.messages, {
          limit: DEFAULT_PAGE_SIZE,
        });

        sendJson(ws, {
          type: 'thread:messages',
          thread: threadSnapshot,
          messages: page.items,
          hasMoreMessages: page.hasMore,
          nextCursor: page.nextCursor,
        });
        broadcastToAgents({
          type: 'thread:updated',
          thread: threadSnapshot,
        });
        return;
      }

      // 4. Send a chat message (Customer or Support Agent)
      if (type === 'message:send') {
        if (meta.role !== 'customer' && meta.role !== 'agent') {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }

        const threadId =
          meta.role === 'customer'
            ? meta.threadId || ''
            : typeof msg.threadId === 'string'
            ? msg.threadId.trim()
            : '';
        if (!isValidSupportId(threadId)) return;

        const cleanText = sanitizeSupportText(msg.text, SUPPORT_CHAT_MAX_MESSAGE_LENGTH);
        if (!cleanText) {
          sendJson(ws, { type: 'error', code: 'empty-message' });
          return;
        }

        const rawMsgId = typeof msg.messageId === 'string' ? msg.messageId.trim() : '';
        const messageId = isValidSupportId(rawMsgId) ? rawMsgId : createSupportMessageId();
        const now = Date.now();

        let entry = threads.get(threadId);

        if (meta.role === 'customer') {
          if (entry && entry.thread.status === 'resolved') {
            sendJson(ws, { type: 'error', code: 'thread-resolved' });
            return;
          }
          if (!entry) {
            if (threads.size >= MAX_CHAT_THREADS) {
              // Evict oldest resolved thread if capacity reached
              const oldestResolved = Array.from(threads.values())
                .filter((t) => t.thread.status === 'resolved')
                .sort((a, b) => a.thread.updatedAtMs - b.thread.updatedAtMs)[0];
              if (oldestResolved) {
                threads.delete(oldestResolved.thread.id);
              } else {
                sendJson(ws, { type: 'error', code: 'capacity-reached' });
                return;
              }
            }
            const topic =
              sanitizeSupportText(msg.topic, SUPPORT_CHAT_MAX_TOPIC_LENGTH) ||
              meta.topic ||
              'استفسار عام';
            entry = {
              clientSecret: meta.clientSecret || crypto.randomBytes(16).toString('hex'),
              messages: [],
              thread: {
                id: threadId,
                customerUid: meta.customerUid,
                customerName: meta.customerName || 'عميل توصيلة',
                customerRole: meta.customerRole || 'rider',
                customerPhone: meta.customerPhone || '',
                topic,
                status: 'open',
                createdAtMs: now,
                updatedAtMs: now,
                lastMessageText: cleanText.slice(0, SUPPORT_CHAT_MAX_PREVIEW_LENGTH),
                lastMessageSender: 'customer',
                unreadByAdmin: 0,
                unreadByCustomer: 0,
                customerOnline: true,
                customerTyping: false,
                agentTyping: false,
              },
            };
            threads.set(threadId, entry);
          } else if (typeof msg.topic === 'string' && msg.topic.trim().length >= 2) {
            entry.thread.topic = sanitizeSupportText(msg.topic, SUPPORT_CHAT_MAX_TOPIC_LENGTH);
          }
        } else {
          // Agent sending to existing thread
          if (!entry) {
            sendJson(ws, { type: 'error', code: 'thread-not-found' });
            return;
          }
        }

        // Idempotency guard: if messageId already stored, ack without duplicating
        const duplicate = entry.messages.find((m) => m.id === messageId);
        if (duplicate) {
          sendJson(ws, {
            type: 'message:new',
            thread: { ...entry.thread, customerOnline: isCustomerConnected(threadId) },
            message: duplicate,
          });
          return;
        }

        const senderRole = meta.role === 'agent' ? 'agent' : 'customer';
        const senderName =
          senderRole === 'agent'
            ? sanitizeSupportText(msg.senderName, SUPPORT_CHAT_MAX_NAME_LENGTH) ||
              'فريق خدمة العملاء'
            : entry.thread.customerName;

        const message: SupportChatMessage = {
          id: messageId,
          threadId,
          senderRole,
          senderName,
          senderUid: senderRole === 'customer' ? entry.thread.customerUid : undefined,
          text: cleanText,
          createdAtMs: now,
          status: 'sent',
        };

        entry.messages.push(message);
        if (entry.messages.length > MAX_MESSAGES_PER_THREAD) {
          entry.messages.splice(0, entry.messages.length - MAX_MESSAGES_PER_THREAD);
        }

        entry.thread.updatedAtMs = now;
        entry.thread.lastMessageText = cleanText.slice(0, SUPPORT_CHAT_MAX_PREVIEW_LENGTH);
        entry.thread.lastMessageSender = senderRole;
        if (senderRole === 'customer') {
          entry.thread.unreadByAdmin = Math.min(999, entry.thread.unreadByAdmin + 1);
          entry.thread.unreadByCustomer = 0;
          entry.thread.customerTyping = false;
        } else {
          entry.thread.unreadByCustomer = Math.min(999, entry.thread.unreadByCustomer + 1);
          entry.thread.unreadByAdmin = 0;
          entry.thread.agentTyping = false;
        }

        const threadSnapshot: SupportChatThread = {
          ...entry.thread,
          customerOnline: isCustomerConnected(threadId),
        };

        const eventPayload = {
          type: 'message:new',
          thread: threadSnapshot,
          message,
        };
        broadcastToAgents(eventPayload);
        broadcastToThreadCustomers(threadId, eventPayload);
        return;
      }

      // 5. Mark thread read
      if (type === 'thread:read') {
        const threadId =
          meta.role === 'customer'
            ? meta.threadId || ''
            : typeof msg.threadId === 'string'
            ? msg.threadId.trim()
            : '';
        if (!isValidSupportId(threadId)) return;
        const entry = threads.get(threadId);
        if (!entry) return;

        if (meta.role === 'customer') {
          entry.thread.unreadByCustomer = 0;
        } else if (meta.role === 'agent') {
          entry.thread.unreadByAdmin = 0;
        } else {
          return;
        }

        const threadSnapshot: SupportChatThread = {
          ...entry.thread,
          customerOnline: isCustomerConnected(threadId),
        };
        broadcastToAgents({ type: 'thread:updated', thread: threadSnapshot });
        broadcastToThreadCustomers(threadId, { type: 'thread:updated', thread: threadSnapshot });
        return;
      }

      // 6. Real-time typing indicator
      if (type === 'typing:update') {
        const threadId =
          meta.role === 'customer'
            ? meta.threadId || ''
            : typeof msg.threadId === 'string'
            ? msg.threadId.trim()
            : '';
        if (!isValidSupportId(threadId)) return;
        const entry = threads.get(threadId);
        if (!entry) return;

        const isTyping = Boolean(msg.isTyping);
        if (meta.role === 'customer') {
          entry.thread.customerTyping = isTyping;
          broadcastToAgents({
            type: 'typing:update',
            threadId,
            role: 'customer',
            isTyping,
          });
        } else if (meta.role === 'agent') {
          entry.thread.agentTyping = isTyping;
          broadcastToThreadCustomers(threadId, {
            type: 'typing:update',
            threadId,
            role: 'agent',
            isTyping,
          });
        }
        return;
      }

      // 7. Support Agent resolves or reopens a conversation
      if (type === 'thread:status') {
        if (meta.role !== 'agent') {
          sendJson(ws, { type: 'error', code: 'unauthorized' });
          return;
        }
        const threadId = typeof msg.threadId === 'string' ? msg.threadId.trim() : '';
        const nextStatus: SupportChatStatus = msg.status === 'resolved' ? 'resolved' : 'open';
        if (!isValidSupportId(threadId)) return;
        const entry = threads.get(threadId);
        if (!entry) return;

        entry.thread.status = nextStatus;
        entry.thread.updatedAtMs = Date.now();
        if (nextStatus === 'resolved') {
          entry.thread.unreadByAdmin = 0;
          entry.thread.agentTyping = false;
        }
        const threadSnapshot: SupportChatThread = {
          ...entry.thread,
          customerOnline: isCustomerConnected(threadId),
        };
        broadcastToAgents({ type: 'thread:updated', thread: threadSnapshot });
        broadcastToThreadCustomers(threadId, { type: 'thread:updated', thread: threadSnapshot });
      }
    });

    ws.on('close', () => {
      const meta = socketMeta.get(ws);
      socketMeta.delete(ws);
      if (!meta) return;

      if (meta.role === 'agent') {
        broadcastAgentPresence();
      } else if (meta.role === 'customer' && meta.threadId) {
        const entry = threads.get(meta.threadId);
        if (entry) {
          entry.thread.customerTyping = false;
          entry.thread.customerOnline = isCustomerConnected(meta.threadId);
          broadcastToAgents({
            type: 'thread:updated',
            thread: entry.thread,
          });
        }
      }
    });
  });

  return {
    wss,
    canAcceptUpgrade: () => socketMeta.size < MAX_SUPPORT_WS_CLIENTS,
  };
}

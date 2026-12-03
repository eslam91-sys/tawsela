import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupportChatMessage, SupportChatThread } from '../types/tawseela.ts';
import {
  SUPPORT_CHAT_MAX_MESSAGE_LENGTH,
  countTotalUnreadForAdmin,
  createSupportThreadId,
  filterSupportThreads,
  isValidSupportId,
  mergeMessagesIdempotent,
  paginateMessagesBeforeCursor,
  sanitizeSupportText,
  sanitizeSupportThreadMeta,
  validateSupportMessageInput,
} from './supportChat.ts';

test('validateSupportMessageInput rejects empty or oversized messages and cleans control chars', () => {
  const empty = validateSupportMessageInput('   ', 'ar');
  assert.equal(empty.ok, false);

  const oversized = validateSupportMessageInput('a'.repeat(SUPPORT_CHAT_MAX_MESSAGE_LENGTH + 5), 'en');
  assert.equal(oversized.ok, false);

  const valid = validateSupportMessageInput('  مرحباً\u0000 خدمة العملاء  ', 'ar');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.text, 'مرحباً خدمة العملاء');
  }
});

test('isValidSupportId and sanitizeSupportThreadMeta enforce strict ID and length bounds', () => {
  assert.equal(isValidSupportId('chat_user-123'), true);
  assert.equal(isValidSupportId('chat/bad$id'), false);
  assert.equal(isValidSupportId('a'.repeat(200)), false);

  const threadId = createSupportThreadId('uid_42');
  assert.equal(threadId, 'chat_uid_42');
  assert.equal(isValidSupportId(threadId), true);

  const clean = sanitizeSupportThreadMeta({
    id: 'bad/id!*',
    customerName: 'أ',
    customerRole: 'captain',
    customerPhone: '01012345678',
    topic: 'مفقودات'.repeat(30),
  });
  assert.equal(isValidSupportId(clean.id), true);
  assert.equal(clean.customerName, 'عميل توصيلة');
  assert.equal(clean.customerRole, 'captain');
  assert.ok(clean.topic.length <= 80);
});

test('mergeMessagesIdempotent deduplicates reconnect replays and upgrades optimistic status', () => {
  const optimistic: SupportChatMessage[] = [
    {
      id: 'msg_1',
      threadId: 'chat_1',
      senderRole: 'customer',
      senderName: 'أحمد',
      text: 'مرحباً',
      createdAtMs: 1000,
      status: 'sending',
    },
  ];

  const confirmedFromServer: SupportChatMessage[] = [
    {
      id: 'msg_1',
      threadId: 'chat_1',
      senderRole: 'customer',
      senderName: 'أحمد',
      text: 'مرحباً',
      createdAtMs: 1000,
      status: 'sent',
    },
    {
      id: 'msg_2',
      threadId: 'chat_1',
      senderRole: 'agent',
      senderName: 'دعم توصيلة',
      text: 'أهلاً بك، كيف نساعدك؟',
      createdAtMs: 2000,
      status: 'sent',
    },
  ];

  const mergedOnce = mergeMessagesIdempotent(optimistic, confirmedFromServer);
  assert.equal(mergedOnce.length, 2);
  assert.equal(mergedOnce[0].status, 'sent');
  assert.equal(mergedOnce[1].senderRole, 'agent');

  // Replaying same broadcast produces zero duplicates
  const mergedTwice = mergeMessagesIdempotent(mergedOnce, confirmedFromServer);
  assert.equal(mergedTwice.length, 2);
});

test('paginateMessagesBeforeCursor enforces bounded keyset pagination from newest backwards', () => {
  const all: SupportChatMessage[] = Array.from({ length: 45 }, (_, idx) => ({
    id: `msg_${String(idx + 1).padStart(3, '0')}`,
    threadId: 'chat_1',
    senderRole: idx % 2 === 0 ? 'customer' : 'agent',
    senderName: idx % 2 === 0 ? 'سارة' : 'فريق الدعم',
    text: `Message ${idx + 1}`,
    createdAtMs: 1000 + idx * 100,
    status: 'sent',
  }));

  const page1 = paginateMessagesBeforeCursor(all, { limit: 20 });
  assert.equal(page1.items.length, 20);
  assert.equal(page1.items[0].id, 'msg_026');
  assert.equal(page1.items[19].id, 'msg_045');
  assert.equal(page1.hasMore, true);
  assert.equal(page1.nextCursor, 'msg_026');

  const page2 = paginateMessagesBeforeCursor(all, { limit: 20, beforeId: page1.nextCursor });
  assert.equal(page2.items.length, 20);
  assert.equal(page2.items[0].id, 'msg_006');
  assert.equal(page2.items[19].id, 'msg_025');
  assert.equal(page2.hasMore, true);

  const page3 = paginateMessagesBeforeCursor(all, { limit: 20, beforeId: page2.nextCursor });
  assert.equal(page3.items.length, 5);
  assert.equal(page3.items[0].id, 'msg_001');
  assert.equal(page3.hasMore, false);
  assert.equal(page3.nextCursor, null);
});

test('filterSupportThreads and countTotalUnreadForAdmin prioritize open threads and match search', () => {
  const threads: SupportChatThread[] = [
    {
      id: 'chat_old_resolved',
      customerName: 'كريم علي',
      customerRole: 'rider',
      customerPhone: '0100000001',
      topic: 'الدفع والمحفظة',
      status: 'resolved',
      createdAtMs: 1000,
      updatedAtMs: 9000,
      lastMessageText: 'شكراً تم الحل',
      lastMessageSender: 'customer',
      unreadByAdmin: 3,
      unreadByCustomer: 0,
    },
    {
      id: 'chat_open_1',
      customerName: 'منى حسن',
      customerRole: 'rider',
      customerPhone: '0100000002',
      topic: 'مفقودات داخل السيارة',
      status: 'open',
      createdAtMs: 2000,
      updatedAtMs: 5000,
      lastMessageText: 'نسيت الموبايل في السيارة',
      lastMessageSender: 'customer',
      unreadByAdmin: 2,
      unreadByCustomer: 0,
    },
    {
      id: 'chat_open_2',
      customerName: 'محمود كابتن',
      customerRole: 'captain',
      customerPhone: '0100000003',
      topic: 'دعم الكباتن',
      status: 'open',
      createdAtMs: 3000,
      updatedAtMs: 7000,
      lastMessageText: 'استفسار عن البونص',
      lastMessageSender: 'customer',
      unreadByAdmin: 1,
      unreadByCustomer: 0,
    },
  ];

  // Resolved threads don't count toward active open unread total
  assert.equal(countTotalUnreadForAdmin(threads), 3);

  const sorted = filterSupportThreads(threads, { statusFilter: 'all' });
  assert.equal(sorted[0].id, 'chat_open_2');
  assert.equal(sorted[1].id, 'chat_open_1');
  assert.equal(sorted[2].id, 'chat_old_resolved');

  const searchLost = filterSupportThreads(threads, { statusFilter: 'open', searchQuery: 'موبايل' });
  assert.equal(searchLost.length, 1);
  assert.equal(searchLost[0].id, 'chat_open_1');
  assert.equal(sanitizeSupportText('  ok  ', 10), 'ok');
});

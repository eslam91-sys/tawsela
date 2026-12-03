import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  AuthMethod,
  DepartmentEmployee,
  DepartmentEmployeeRole,
  DepartmentEmployeeStatus,
  PaymentMethodId,
  RiderAccountRecord,
  UserProfile,
  UserRole,
} from './types/tawseela.ts';
import { sanitizeUserAccountFields } from './utils/tawseela.ts';
import { clampPageSize, DEFAULT_PAGE_SIZE } from './utils/performance.ts';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function canWriteVerifiedProfile(user: User): boolean {
  const hasPhoneProvider = user.providerData.some(
    (p) => p.providerId === 'phone'
  );
  return Boolean(user.emailVerified || hasPhoneProvider || user.phoneNumber);
}

function mapUserAccountData(uid: string, data: DocumentData): UserProfile {
  return {
    uid: String(data.uid ?? uid),
    name: String(data.name ?? ''),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    role: data.role === 'captain' ? 'captain' : 'rider',
    authProvider:
      data.authProvider === 'google' ||
      data.authProvider === 'phone' ||
      data.authProvider === 'email'
        ? data.authProvider
        : 'email',
    homeAddress: String(data.homeAddress ?? 'المعادي — شارع 9'),
    workAddress: String(data.workAddress ?? 'القرية الذكية — مبنى B4'),
    walletBalance: Number(data.walletBalance ?? 350),
    preferredPayment:
      data.preferredPayment === 'wallet' ||
      data.preferredPayment === 'cash' ||
      data.preferredPayment === 'card'
        ? data.preferredPayment
        : 'card',
    vehicleModel: String(data.vehicleModel ?? ''),
    vehiclePlate: String(data.vehiclePlate ?? ''),
    captainOnline: Boolean(data.captainOnline),
    riderRatingAverage:
      typeof data.riderRatingAverage === 'number' && Number.isFinite(data.riderRatingAverage)
        ? Math.min(5, Math.max(0, Number(data.riderRatingAverage)))
        : 5.0,
    riderRatingCount:
      typeof data.riderRatingCount === 'number' && Number.isFinite(data.riderRatingCount)
        ? Math.max(0, Math.round(Number(data.riderRatingCount)))
        : 0,
    riderRatingSum:
      typeof data.riderRatingSum === 'number' && Number.isFinite(data.riderRatingSum)
        ? Math.max(0, Number(data.riderRatingSum))
        : 0,
    emailVerified: auth.currentUser?.emailVerified ?? true,
  };
}

export async function fetchUserAccount(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return mapUserAccountData(uid, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserAccountInFirestore(
  user: User,
  draft: {
    name: string;
    email?: string;
    phone?: string;
    role: UserRole;
    authProvider: AuthMethod;
    vehicleModel?: string;
    vehiclePlate?: string;
  }
): Promise<UserProfile> {
  const clean = sanitizeUserAccountFields({
    name: draft.name || user.displayName || 'مستخدم توصيلة',
    email: draft.email ?? user.email ?? '',
    phone: draft.phone ?? user.phoneNumber ?? '',
    role: draft.role,
    authProvider: draft.authProvider,
    walletBalance: 350,
    preferredPayment: 'card',
    vehicleModel: draft.vehicleModel,
    vehiclePlate: draft.vehiclePlate,
    captainOnline: draft.role === 'captain',
  });

  const localProfile: UserProfile = {
    uid: user.uid,
    ...clean,
    emailVerified: canWriteVerifiedProfile(user),
  };

  if (!canWriteVerifiedProfile(user)) {
    return localProfile;
  }

  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      // Reuse already-fetched snapshot directly (avoids duplicate getDoc read)
      return mapUserAccountData(user.uid, existingSnap.data());
    }

    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (clean.role === 'captain') {
      const captainRef = doc(db, 'captains_public', user.uid);
      batch.set(captainRef, {
        uid: user.uid,
        displayName: clean.name,
        vehicleModel: clean.vehicleModel,
        vehiclePlate: clean.vehiclePlate,
        rating: 5.0,
        completedTrips: 0,
        status: 'active',
        online: clean.captainOnline,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return localProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }
}

export async function updateUserAccountInFirestore(
  user: User,
  currentProfile: UserProfile,
  patch: Partial<{
    name: string;
    phone: string;
    homeAddress: string;
    workAddress: string;
    walletBalance: number;
    preferredPayment: PaymentMethodId;
    vehicleModel: string;
    vehiclePlate: string;
    captainOnline: boolean;
  }>
): Promise<void> {
  if (!canWriteVerifiedProfile(user)) return;

  const merged = sanitizeUserAccountFields({
    name: patch.name ?? currentProfile.name,
    email: currentProfile.email ?? user.email ?? '',
    phone: patch.phone ?? currentProfile.phone,
    role: currentProfile.role,
    authProvider: currentProfile.authProvider ?? 'email',
    homeAddress: patch.homeAddress ?? currentProfile.homeAddress,
    workAddress: patch.workAddress ?? currentProfile.workAddress,
    walletBalance: patch.walletBalance ?? currentProfile.walletBalance,
    preferredPayment: patch.preferredPayment ?? currentProfile.preferredPayment,
    vehicleModel: patch.vehicleModel ?? currentProfile.vehicleModel,
    vehiclePlate: patch.vehiclePlate ?? currentProfile.vehiclePlate,
    captainOnline: patch.captainOnline ?? currentProfile.captainOnline,
  });

  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const updates: Array<Promise<unknown>> = [
      updateDoc(userRef, {
        name: merged.name,
        phone: merged.phone,
        homeAddress: merged.homeAddress,
        workAddress: merged.workAddress,
        walletBalance: merged.walletBalance,
        preferredPayment: merged.preferredPayment,
        vehicleModel: merged.vehicleModel,
        vehiclePlate: merged.vehiclePlate,
        captainOnline: merged.captainOnline,
        updatedAt: serverTimestamp(),
      }),
    ];

    if (merged.role === 'captain') {
      const captainRef = doc(db, 'captains_public', user.uid);
      updates.push(
        updateDoc(captainRef, {
          displayName: merged.name,
          vehicleModel: merged.vehicleModel,
          vehiclePlate: merged.vehiclePlate,
          online: merged.captainOnline,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Ignore if public doc not yet provisioned
        })
      );
    }

    // Parallelize independent profile + public captain writes to kill request waterfall
    await Promise.all(updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export type RiderFirestoreCursor = QueryDocumentSnapshot<DocumentData> | null;

export interface FirestoreRidersPageResult {
  items: RiderAccountRecord[];
  nextCursor: RiderFirestoreCursor;
  hasMore: boolean;
  pageSize: number;
}

function mapRiderAccountDoc(snap: QueryDocumentSnapshot<DocumentData>): RiderAccountRecord {
  const data = snap.data();
  const count =
    typeof data.riderRatingCount === 'number' && Number.isFinite(data.riderRatingCount)
      ? Math.max(0, Math.round(data.riderRatingCount))
      : 0;
  const sum =
    typeof data.riderRatingSum === 'number' && Number.isFinite(data.riderRatingSum)
      ? Math.max(0, Number(data.riderRatingSum))
      : 0;
  const avg =
    typeof data.riderRatingAverage === 'number' && Number.isFinite(data.riderRatingAverage)
      ? Math.min(5, Math.max(0, Number(data.riderRatingAverage)))
      : count > 0
      ? Number((sum / count).toFixed(2))
      : 5.0;

  return {
    id: String(data.uid ?? snap.id),
    uid: String(data.uid ?? snap.id),
    name: String(data.name ?? 'راكب توصيلة'),
    phone: String(data.phone ?? ''),
    email: String(data.email ?? ''),
    walletBalance: Number(data.walletBalance ?? 0),
    preferredPayment:
      data.preferredPayment === 'wallet' ||
      data.preferredPayment === 'cash' ||
      data.preferredPayment === 'card'
        ? data.preferredPayment
        : 'card',
    riderRatingAverage: avg,
    riderRatingCount: count,
    riderRatingSum: sum,
    historicalRatedTrips: count,
    historicalRatingSum: sum,
    source: 'firestore',
  };
}

/**
 * Rule 2 (Pagination): Keyset/cursor-paginated Firestore rider listing.
 * Always enforces a bounded limit (default 20, max 100) and deterministic ordering
 * with a unique documentId() tie-breaker.
 */
export async function fetchRiderAccountsPageFromFirestore(options: {
  pageSize?: number;
  cursor?: RiderFirestoreCursor;
} = {}): Promise<FirestoreRidersPageResult> {
  const path = 'users';
  const safeLimit = clampPageSize(options.pageSize, DEFAULT_PAGE_SIZE);
  const fetchCount = safeLimit + 1;

  const buildQuery = (useCreatedAtOrder: boolean) => {
    const constraints: QueryConstraint[] = [where('role', '==', 'rider')];
    if (useCreatedAtOrder) {
      constraints.push(orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'));
    } else {
      constraints.push(orderBy(documentId(), 'desc'));
    }
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(fetchCount));
    return query(collection(db, 'users'), ...constraints);
  };

  try {
    let snapshot;
    try {
      snapshot = await getDocs(buildQuery(true));
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'failed-precondition') {
        // Fallback when composite index (role, createdAt) is not yet built; still strictly bounded & deterministic
        snapshot = await getDocs(buildQuery(false));
      } else {
        throw err;
      }
    }

    const hasMore = snapshot.docs.length > safeLimit;
    const pageDocs = hasMore ? snapshot.docs.slice(0, safeLimit) : snapshot.docs;
    const nextCursor = hasMore && pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;

    return {
      items: pageDocs.map(mapRiderAccountDoc),
      nextCursor,
      hasMore,
      pageSize: safeLimit,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRiderAccountsFromFirestore(
  pageSize = DEFAULT_PAGE_SIZE
): Promise<RiderAccountRecord[]> {
  const page = await fetchRiderAccountsPageFromFirestore({ pageSize });
  return page.items;
}

export async function updateRiderRatingInFirestore(
  userId: string,
  stats: {
    riderRatingAverage: number;
    riderRatingCount: number;
    riderRatingSum: number;
  }
): Promise<void> {
  const safeAverage = Math.min(5, Math.max(0, Number(stats.riderRatingAverage.toFixed(2))));
  const safeCount = Math.min(1000000, Math.max(0, Math.round(stats.riderRatingCount)));
  const safeSum = Math.min(5000000, Math.max(0, Number(stats.riderRatingSum.toFixed(2))));
  const userPath = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      riderRatingAverage: safeAverage,
      riderRatingCount: safeCount,
      riderRatingSum: safeSum,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function persistSupportMessageToFirestore(
  user: User,
  params: {
    threadId: string;
    messageId: string;
    customerUid: string;
    customerName: string;
    customerRole: UserRole;
    customerPhone: string;
    topic: string;
    senderRole: 'customer' | 'agent';
    senderName: string;
    text: string;
  }
): Promise<void> {
  if (!canWriteVerifiedProfile(user)) return;

  const safeThreadId = params.threadId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeMsgId = params.messageId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeCustomerUid = params.customerUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeCustomerName = (params.customerName.trim() || 'عميل توصيلة').slice(0, 80);
  const safeSenderName = (params.senderName.trim() || 'عميل توصيلة').slice(0, 80);
  const safePhone = params.customerPhone.trim().slice(0, 32);
  const safeTopic = (params.topic.trim() || 'استفسار عام').slice(0, 80);
  const safeText = params.text.trim().slice(0, 1000);
  const safePreview = safeText.slice(0, 160);

  if (!safeThreadId || !safeMsgId || !safeCustomerUid || !safeText) return;

  const threadPath = `support_chats/${safeThreadId}`;
  try {
    const threadRef = doc(db, 'support_chats', safeThreadId);
    const msgRef = doc(db, 'support_chats', safeThreadId, 'messages', safeMsgId);
    const existingSnap = await getDoc(threadRef);
    const batch = writeBatch(db);

    if (!existingSnap.exists()) {
      batch.set(threadRef, {
        id: safeThreadId,
        customerUid: safeCustomerUid,
        customerName: safeCustomerName.length >= 2 ? safeCustomerName : 'عميل توصيلة',
        customerRole: params.customerRole === 'captain' ? 'captain' : 'rider',
        customerPhone: safePhone,
        topic: safeTopic.length >= 2 ? safeTopic : 'استفسار عام',
        status: 'open',
        lastMessageText: safePreview,
        lastMessageSender: params.senderRole,
        unreadByAdmin: params.senderRole === 'customer' ? 1 : 0,
        unreadByCustomer: params.senderRole === 'agent' ? 1 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prevData = existingSnap.data();
      const prevUnreadAdmin = Math.min(999, Math.max(0, Number(prevData.unreadByAdmin) || 0));
      const prevUnreadCustomer = Math.min(999, Math.max(0, Number(prevData.unreadByCustomer) || 0));
      batch.update(threadRef, {
        topic: safeTopic.length >= 2 ? safeTopic : String(prevData.topic || 'استفسار عام'),
        lastMessageText: safePreview,
        lastMessageSender: params.senderRole,
        unreadByAdmin: params.senderRole === 'customer' ? prevUnreadAdmin + 1 : 0,
        unreadByCustomer: params.senderRole === 'agent' ? prevUnreadCustomer + 1 : 0,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(msgRef, {
      id: safeMsgId,
      threadId: safeThreadId,
      customerUid: safeCustomerUid,
      senderUid: user.uid,
      senderRole: params.senderRole,
      senderName: safeSenderName.length >= 2 ? safeSenderName : 'عميل توصيلة',
      text: safeText,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, threadPath);
  }
}

export async function fetchSupportMessagesPageFromFirestore(
  threadId: string,
  customerUid: string,
  pageSize = DEFAULT_PAGE_SIZE
): Promise<
  Array<{
    id: string;
    threadId: string;
    senderRole: 'customer' | 'agent';
    senderName: string;
    senderUid: string;
    text: string;
    createdAtMs: number;
  }>
> {
  const safeThreadId = threadId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeLimit = clampPageSize(pageSize, DEFAULT_PAGE_SIZE);
  const path = `support_chats/${safeThreadId}/messages`;
  try {
    const q = query(
      collection(db, 'support_chats', safeThreadId, 'messages'),
      where('customerUid', '==', customerUid),
      orderBy(documentId(), 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts =
          data.createdAt && typeof data.createdAt.toMillis === 'function'
            ? Number(data.createdAt.toMillis())
            : Date.now();
        return {
          id: String(data.id ?? d.id),
          threadId: String(data.threadId ?? safeThreadId),
          senderRole: data.senderRole === 'agent' ? ('agent' as const) : ('customer' as const),
          senderName: String(data.senderName ?? 'دعم توصيلة'),
          senderUid: String(data.senderUid ?? ''),
          text: String(data.text ?? ''),
          createdAtMs: ts,
        };
      })
      .reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function mapDepartmentEmployeeDoc(
  snap: QueryDocumentSnapshot<DocumentData>
): DepartmentEmployee {
  const data = snap.data();
  const validRoles: DepartmentEmployeeRole[] = ['supervisor', 'operator', 'support', 'auditor'];
  const role: DepartmentEmployeeRole = validRoles.includes(data.role) ? data.role : 'operator';
  const status: DepartmentEmployeeStatus = data.status === 'suspended' ? 'suspended' : 'active';
  return {
    id: String(data.id ?? snap.id),
    departmentId: String(data.departmentId ?? ''),
    departmentCode: String(data.departmentCode ?? ''),
    fullName: String(data.fullName ?? ''),
    jobTitle: String(data.jobTitle ?? ''),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    role,
    status,
    addedBy: String(data.addedBy ?? 'مسئول النظام'),
    addedByUid: String(data.addedByUid ?? ''),
    notes: String(data.notes ?? ''),
    joinedAt: String(data.joinedAt ?? new Date().toISOString().slice(0, 10)),
    syncedToFirestore: true,
  };
}

export async function createDepartmentEmployeeInFirestore(
  user: User,
  employee: DepartmentEmployee
): Promise<void> {
  if (!canWriteVerifiedProfile(user)) return;
  const safeId = employee.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeDeptId = employee.departmentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId || !safeDeptId) return;
  const path = `department_employees/${safeId}`;
  try {
    await setDoc(doc(db, 'department_employees', safeId), {
      id: safeId,
      departmentId: safeDeptId,
      departmentCode: employee.departmentCode.trim().slice(0, 20),
      fullName: employee.fullName.trim().slice(0, 80),
      jobTitle: employee.jobTitle.trim().slice(0, 80),
      email: employee.email.trim().slice(0, 160),
      phone: employee.phone.trim().slice(0, 32),
      role: employee.role,
      status: employee.status,
      addedBy: (employee.addedBy.trim() || 'مسئول النظام').slice(0, 80),
      addedByUid: user.uid,
      notes: (employee.notes ?? '').trim().slice(0, 240),
      joinedAt: employee.joinedAt.slice(0, 32),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDepartmentEmployeeInFirestore(
  user: User,
  employee: DepartmentEmployee
): Promise<void> {
  if (!canWriteVerifiedProfile(user)) return;
  const safeId = employee.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeDeptId = employee.departmentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId || !safeDeptId) return;
  const path = `department_employees/${safeId}`;
  try {
    await updateDoc(doc(db, 'department_employees', safeId), {
      departmentId: safeDeptId,
      departmentCode: employee.departmentCode.trim().slice(0, 20),
      fullName: employee.fullName.trim().slice(0, 80),
      jobTitle: employee.jobTitle.trim().slice(0, 80),
      email: employee.email.trim().slice(0, 160),
      phone: employee.phone.trim().slice(0, 32),
      role: employee.role,
      status: employee.status,
      notes: (employee.notes ?? '').trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDepartmentEmployeeInFirestore(
  user: User,
  employeeId: string
): Promise<void> {
  if (!canWriteVerifiedProfile(user)) return;
  const safeId = employeeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId) return;
  const path = `department_employees/${safeId}`;
  try {
    await deleteDoc(doc(db, 'department_employees', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchDepartmentEmployeesPageFromFirestore(
  pageSize = DEFAULT_PAGE_SIZE
): Promise<DepartmentEmployee[]> {
  const safeLimit = clampPageSize(pageSize, DEFAULT_PAGE_SIZE);
  const path = 'department_employees';
  try {
    const q = query(
      collection(db, 'department_employees'),
      orderBy(documentId(), 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapDepartmentEmployeeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}




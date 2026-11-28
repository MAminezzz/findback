import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  Chat,
  ChatMessage,
  Claim,
  Item,
  ItemCategory,
  ItemSecret,
  ItemType,
} from '../types/models';

function requireDb() {
  if (!db) {
    throw new Error(
      'Firestore is not initialized. Check your Firebase environment variables.',
    );
  }
  return db;
}

export interface CreateItemInput {
  ownerUid: string;
  ownerName: string;
  type: ItemType;
  title: string;
  category: ItemCategory;
  color: string;
  description: string;
  campusArea: string;
  date: string;
  questions: string[];
  thumbnailDataUrl?: string;
  expectedDetails?: string;
}

export function sanitizeOwnerDisplayName(displayName: string | null | undefined): string {
  const cleaned = (displayName ?? '').trim();
  if (!cleaned) return 'Campus Student';
  // Never store an email address in public item/claim documents
  if (cleaned.includes('@')) {
    return cleaned.split('@')[0].slice(0, 80) || 'Campus Student';
  }
  return cleaned.slice(0, 80);
}

export async function createItemPost(input: CreateItemInput): Promise<string> {
  const firestore = requireDb();
  const itemRef = doc(collection(firestore, 'items'));
  const now = Date.now();

  const itemPayload: Omit<Item, 'id'> = {
    ownerUid: input.ownerUid,
    ownerName: sanitizeOwnerDisplayName(input.ownerName),
    type: input.type,
    title: input.title.trim(),
    category: input.category,
    color: input.color.trim(),
    description: input.description.trim(),
    campusArea: input.campusArea.trim(),
    date: input.date,
    status: 'active',
    questions: input.questions.map((q) => q.trim()).filter(Boolean).slice(0, 5),
    ...(input.thumbnailDataUrl ? { thumbnailDataUrl: input.thumbnailDataUrl } : {}),
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(firestore);
  batch.set(itemRef, itemPayload);

  const secretText = (input.expectedDetails ?? '').trim();
  if (input.type === 'found' || secretText.length > 0) {
    const secretRef = doc(firestore, 'itemSecrets', itemRef.id);
    const secretPayload: ItemSecret = {
      itemId: itemRef.id,
      ownerUid: input.ownerUid,
      expectedDetails: secretText,
      updatedAt: now,
    };
    batch.set(secretRef, secretPayload);
  }

  await batch.commit();
  return itemRef.id;
}

export async function updateItemPost(
  item: Item,
  updates: {
    title: string;
    category: ItemCategory;
    color: string;
    description: string;
    campusArea: string;
    date: string;
    questions: string[];
    status: 'active' | 'returned';
    thumbnailDataUrl?: string;
  },
  expectedDetails?: string,
): Promise<void> {
  const firestore = requireDb();
  const now = Date.now();
  const itemRef = doc(firestore, 'items', item.id);
  const nextThumbnail = updates.thumbnailDataUrl ?? item.thumbnailDataUrl;

  const payload: Omit<Item, 'id'> = {
    ownerUid: item.ownerUid,
    ownerName: item.ownerName,
    type: item.type,
    title: updates.title.trim(),
    category: updates.category,
    color: updates.color.trim(),
    description: updates.description.trim(),
    campusArea: updates.campusArea.trim(),
    date: updates.date,
    status: updates.status,
    questions: updates.questions.map((q) => q.trim()).filter(Boolean).slice(0, 5),
    ...(nextThumbnail ? { thumbnailDataUrl: nextThumbnail } : {}),
    createdAt: item.createdAt,
    updatedAt: now,
  };

  const batch = writeBatch(firestore);
  batch.set(itemRef, payload);

  if (expectedDetails !== undefined) {
    const secretRef = doc(firestore, 'itemSecrets', item.id);
    batch.set(secretRef, {
      itemId: item.id,
      ownerUid: item.ownerUid,
      expectedDetails: expectedDetails.trim(),
      updatedAt: now,
    });
  }

  await batch.commit();
}

export async function deleteItemPost(itemId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'items', itemId));
  try {
    await deleteDoc(doc(firestore, 'itemSecrets', itemId));
  } catch {
    // Secret doc may not exist for lost items
  }
}

export async function getItemById(itemId: string): Promise<Item | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'items', itemId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Item, 'id'>) };
}

export async function getItemSecret(itemId: string): Promise<ItemSecret | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'itemSecrets', itemId));
  if (!snap.exists()) return null;
  return snap.data() as ItemSecret;
}

export async function listRecentItems(maxItems = 100): Promise<Item[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'items'),
    orderBy('createdAt', 'desc'),
    limit(maxItems),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Item, 'id'>) }));
}

export async function listItemsByOwner(ownerUid: string): Promise<Item[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'items'),
    where('ownerUid', '==', ownerUid),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Item, 'id'>) }));
}

export async function listOppositeActiveCandidates(
  sourceType: ItemType,
  maxCandidates = 20,
): Promise<Item[]> {
  const firestore = requireDb();
  const oppositeType: ItemType = sourceType === 'lost' ? 'found' : 'lost';
  const q = query(
    collection(firestore, 'items'),
    where('status', '==', 'active'),
    where('type', '==', oppositeType),
    orderBy('createdAt', 'desc'),
    limit(Math.min(20, maxCandidates)),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Item, 'id'>) }));
}

export async function submitClaim(params: {
  item: Item;
  claimantUid: string;
  claimantName: string;
  answers: string[];
}): Promise<string> {
  const firestore = requireDb();
  const claimId = `${params.item.id}_${params.claimantUid}`;
  const now = Date.now();
  const payload: Omit<Claim, 'id'> = {
    itemId: params.item.id,
    itemTitle: params.item.title.slice(0, 120),
    claimantUid: params.claimantUid,
    claimantName: sanitizeOwnerDisplayName(params.claimantName),
    finderUid: params.item.ownerUid,
    answers: params.answers.map((a) => a.trim()).slice(0, 5),
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(firestore, 'claims', claimId), payload);
  return claimId;
}

export async function listFinderClaims(finderUid: string): Promise<Claim[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'claims'),
    where('finderUid', '==', finderUid),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Claim, 'id'>) }));
}

export async function listClaimantClaims(claimantUid: string): Promise<Claim[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'claims'),
    where('claimantUid', '==', claimantUid),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Claim, 'id'>) }));
}

export async function decideClaim(
  claim: Claim,
  decision: 'accepted' | 'rejected',
): Promise<void> {
  const firestore = requireDb();
  const now = Date.now();
  const claimRef = doc(firestore, 'claims', claim.id);

  if (decision === 'rejected') {
    await updateDoc(claimRef, { status: 'rejected', updatedAt: now });
    return;
  }

  const batch = writeBatch(firestore);
  batch.update(claimRef, { status: 'accepted', updatedAt: now });

  const chatRef = doc(firestore, 'chats', claim.id);
  const chatPayload: Omit<Chat, 'id'> = {
    claimId: claim.id,
    itemId: claim.itemId,
    itemTitle: claim.itemTitle,
    participants: [claim.finderUid, claim.claimantUid],
    finderUid: claim.finderUid,
    claimantUid: claim.claimantUid,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
  batch.set(chatRef, chatPayload);
  await batch.commit();
}

export async function listMyChats(uid: string): Promise<Chat[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'chats'),
    where('participants', 'array-contains', uid),
    orderBy('updatedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Chat, 'id'>) }));
}

export function subscribeToChatMessages(
  claimId: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'chats', claimId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      onMessages(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        })),
      );
    },
    (err) => onError(err),
  );
}

export async function sendChatMessage(
  claimId: string,
  senderUid: string,
  text: string,
): Promise<void> {
  const firestore = requireDb();
  const msgRef = doc(collection(firestore, 'chats', claimId, 'messages'));
  await setDoc(msgRef, {
    senderUid,
    text: text.trim().slice(0, 1000),
    createdAt: Date.now(),
  });
}

export async function blockChat(claimId: string, uid: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'chats', claimId), {
    status: 'blocked',
    blockedBy: uid,
    updatedAt: Date.now(),
  });
}

export async function markItemReturnedAndCloseChat(chat: Chat): Promise<void> {
  const firestore = requireDb();
  const now = Date.now();
  const item = await getItemById(chat.itemId);
  const batch = writeBatch(firestore);
  batch.update(doc(firestore, 'chats', chat.id), {
    status: 'closed',
    updatedAt: now,
  });
  if (item && item.status === 'active') {
    batch.update(doc(firestore, 'items', item.id), {
      status: 'returned',
      updatedAt: now,
    });
  }
  await batch.commit();
}

export async function createReport(params: {
  reporterUid: string;
  targetType: 'item' | 'chat';
  targetId: string;
  reason: string;
}): Promise<void> {
  const firestore = requireDb();
  const reportRef = doc(collection(firestore, 'reports'));
  await setDoc(reportRef, {
    reporterUid: params.reporterUid,
    targetType: params.targetType,
    targetId: params.targetId,
    reason: params.reason.trim().slice(0, 500),
    createdAt: Date.now(),
  });
}

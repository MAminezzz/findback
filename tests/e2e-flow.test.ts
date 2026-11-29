import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_SEARCH_FILTERS, filterItems } from '../src/lib/searchFilter';
import type { ChatMessage, Item } from '../src/types/models';

const PROJECT_ID = 'findback-e2e-test';
let testEnv: RulesTestEnvironment;

const USER_A_FINDER = 'student_amine';
const USER_B_CLAIMANT = 'student_mouad';
const USER_C_OUTSIDER = 'student_outsider';

beforeAll(async () => {
  const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  });
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('End-to-End Two-User Lost & Found Flow (Firestore + Rules)', () => {
  it('completes post -> search -> claim -> accept -> real-time chat -> mark returned, while blocking third user', async () => {
    const dbA = testEnv.authenticatedContext(USER_A_FINDER).firestore();
    const dbB = testEnv.authenticatedContext(USER_B_CLAIMANT).firestore();
    const dbC = testEnv.authenticatedContext(USER_C_OUTSIDER).firestore();

    const now = Date.now();
    const itemId = 'found_earbuds_01';

    // 1. User A (Finder) posts a FOUND item + private itemSecret
    const batchPost = writeBatch(dbA);
    batchPost.set(doc(dbA, 'items', itemId), {
      ownerUid: USER_A_FINDER,
      ownerName: 'Amine',
      type: 'found',
      title: 'Matte Black Earbuds Case',
      category: 'electronics',
      color: 'black',
      description: 'Found near Science Library second floor desk.',
      campusArea: 'Science Library',
      date: '2026-11-29',
      status: 'active',
      questions: ['What sticker is inside the lid?'],
      createdAt: now,
      updatedAt: now,
    });
    batchPost.set(doc(dbA, 'itemSecrets', itemId), {
      itemId,
      ownerUid: USER_A_FINDER,
      expectedDetails: 'Green star sticker inside the lid.',
      updatedAt: now,
    });
    await batchPost.commit();

    // 2. User B searches active items in Browse
    const snap = await getDocs(
      query(collection(dbB, 'items'), orderBy('createdAt', 'desc'), limit(20)),
    );
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Item, 'id'>),
    }));
    const searchHits = filterItems(items, {
      ...DEFAULT_SEARCH_FILTERS,
      queryText: 'earbuds library',
      type: 'found',
    });
    expect(searchHits.map((i) => i.id)).toEqual([itemId]);

    // Verify User B cannot read User A's private itemSecrets
    await expect(getDoc(doc(dbB, 'itemSecrets', itemId))).rejects.toThrow();

    // 3. User B submits a claim on the found item
    const claimId = `${itemId}_${USER_B_CLAIMANT}`;
    await setDoc(doc(dbB, 'claims', claimId), {
      itemId,
      itemTitle: 'Matte Black Earbuds Case',
      claimantUid: USER_B_CLAIMANT,
      claimantName: 'Mouad',
      finderUid: USER_A_FINDER,
      answers: ['A green star sticker inside the lid'],
      status: 'pending',
      createdAt: now + 100,
      updatedAt: now + 100,
    });

    // 4. User A lists finder claims and reads secret, then accepts claim & opens chat
    const finderClaimsSnap = await getDocs(
      query(collection(dbA, 'claims'), where('finderUid', '==', USER_A_FINDER)),
    );
    expect(finderClaimsSnap.size).toBe(1);
    const secretSnap = await getDoc(doc(dbA, 'itemSecrets', itemId));
    expect(secretSnap.data()?.expectedDetails).toContain('Green star');

    const acceptBatch = writeBatch(dbA);
    acceptBatch.update(doc(dbA, 'claims', claimId), {
      status: 'accepted',
      updatedAt: now + 200,
    });
    acceptBatch.set(doc(dbA, 'chats', claimId), {
      claimId,
      itemId,
      itemTitle: 'Matte Black Earbuds Case',
      participants: [USER_A_FINDER, USER_B_CLAIMANT],
      finderUid: USER_A_FINDER,
      claimantUid: USER_B_CLAIMANT,
      status: 'open',
      createdAt: now + 200,
      updatedAt: now + 200,
    });
    await acceptBatch.commit();

    // 5. Real-time messaging via onSnapshot between User B and User A
    const receivedByA: ChatMessage[] = [];
    const unsub = onSnapshot(
      query(
        collection(dbA, 'chats', claimId, 'messages'),
        orderBy('createdAt', 'asc'),
      ),
      (msgSnap) => {
        receivedByA.splice(
          0,
          receivedByA.length,
          ...msgSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          })),
        );
      },
    );

    await setDoc(doc(collection(dbB, 'chats', claimId, 'messages')), {
      senderUid: USER_B_CLAIMANT,
      text: 'Hi! Can we meet at the Science Library front desk at 2 PM?',
      createdAt: now + 300,
    });
    await setDoc(doc(collection(dbA, 'chats', claimId, 'messages')), {
      senderUid: USER_A_FINDER,
      text: 'Yes, 2 PM at the Science Library desk works!',
      createdAt: now + 400,
    });

    // Wait briefly for onSnapshot delivery
    await new Promise((r) => setTimeout(r, 300));
    unsub();
    expect(receivedByA.map((m) => m.senderUid)).toEqual([
      USER_B_CLAIMANT,
      USER_A_FINDER,
    ]);

    // 6. Third user (User C) is strictly denied chat & claim access
    await expect(getDoc(doc(dbC, 'chats', claimId))).rejects.toThrow();
    await expect(getDoc(doc(dbC, 'claims', claimId))).rejects.toThrow();

    // 7. User A marks item as returned and closes the chat
    const closeBatch = writeBatch(dbA);
    closeBatch.update(doc(dbA, 'chats', claimId), {
      status: 'closed',
      updatedAt: now + 500,
    });
    closeBatch.update(doc(dbA, 'items', itemId), {
      status: 'returned',
      updatedAt: now + 500,
    });
    await closeBatch.commit();

    // Closed chat prevents new messages
    await expect(
      setDoc(doc(collection(dbB, 'chats', claimId, 'messages')), {
        senderUid: USER_B_CLAIMANT,
        text: 'Thanks again!',
        createdAt: now + 600,
      }),
    ).rejects.toThrow();
  });
});

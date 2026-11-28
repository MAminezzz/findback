import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'findback-rules-test';
let testEnv: RulesTestEnvironment;

const FINDER_UID = 'user_finder';
const CLAIMANT_UID = 'user_claimant';
const ATTACKER_UID = 'user_attacker';

function sampleFoundItem(ownerUid = FINDER_UID) {
  const now = 1764370000000;
  return {
    ownerUid,
    ownerName: 'Amine',
    type: 'found',
    title: 'Black Wireless Earbuds Case',
    category: 'electronics',
    color: 'black',
    description: 'Found near the main science library steps.',
    campusArea: 'Science Library',
    date: '2026-11-28',
    status: 'active',
    questions: ['What sticker is inside the lid?'],
    createdAt: now,
    updatedAt: now,
  };
}

function sampleLostItem(ownerUid = CLAIMANT_UID) {
  const now = 1764370000000;
  return {
    ownerUid,
    ownerName: 'Mouad',
    type: 'lost',
    title: 'Blue Water Bottle',
    category: 'other',
    color: 'blue',
    description: 'Lost in Building B lecture hall 2.',
    campusArea: 'Building B',
    date: '2026-11-28',
    status: 'active',
    questions: [],
    createdAt: now,
    updatedAt: now,
  };
}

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
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('FindBack Firestore Security Rules', () => {
  it('blocks unauthenticated item creation and allows owner CRUD', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(anonDb, 'items/item1'), sampleFoundItem()));

    const finderDb = testEnv.authenticatedContext(FINDER_UID).firestore();
    await assertSucceeds(setDoc(doc(finderDb, 'items/item1'), sampleFoundItem()));

    // Public read succeeds without auth
    await assertSucceeds(getDoc(doc(anonDb, 'items/item1')));

    // Attacker cannot update or delete finder's item
    const attackerDb = testEnv.authenticatedContext(ATTACKER_UID).firestore();
    await assertFails(
      updateDoc(doc(attackerDb, 'items/item1'), { title: 'Hacked title' }),
    );
    await assertFails(deleteDoc(doc(attackerDb, 'items/item1')));

    // Owner cannot mutate immutable fields (type/ownerUid)
    await assertFails(
      updateDoc(doc(finderDb, 'items/item1'), { type: 'lost' }),
    );
    await assertFails(
      updateDoc(doc(finderDb, 'items/item1'), { ownerUid: ATTACKER_UID }),
    );

    // Owner can update allowed fields
    await assertSucceeds(
      updateDoc(doc(finderDb, 'items/item1'), {
        title: 'Black Sony Earbuds Case',
        updatedAt: 1764370005000,
      }),
    );
  });

  it('protects itemSecrets strictly for the item owner', async () => {
    const finderDb = testEnv.authenticatedContext(FINDER_UID).firestore();
    const claimantDb = testEnv.authenticatedContext(CLAIMANT_UID).firestore();
    const attackerDb = testEnv.authenticatedContext(ATTACKER_UID).firestore();

    await setDoc(doc(finderDb, 'items/item1'), sampleFoundItem());

    // Owner can write and read secret
    await assertSucceeds(
      setDoc(doc(finderDb, 'itemSecrets/item1'), {
        itemId: 'item1',
        ownerUid: FINDER_UID,
        expectedDetails: 'Has a green star sticker inside.',
        updatedAt: 1764370000000,
      }),
    );
    await assertSucceeds(getDoc(doc(finderDb, 'itemSecrets/item1')));

    // Claimant and third user cannot read or write itemSecrets
    await assertFails(getDoc(doc(claimantDb, 'itemSecrets/item1')));
    await assertFails(getDoc(doc(attackerDb, 'itemSecrets/item1')));
    await assertFails(
      setDoc(doc(attackerDb, 'itemSecrets/item1'), {
        itemId: 'item1',
        ownerUid: ATTACKER_UID,
        expectedDetails: 'Spoofed',
        updatedAt: 1764370000000,
      }),
    );
  });

  it('enforces claims rules: found items only, no self-claim, no forged finderUid, finder-only decision', async () => {
    const finderDb = testEnv.authenticatedContext(FINDER_UID).firestore();
    const claimantDb = testEnv.authenticatedContext(CLAIMANT_UID).firestore();
    const attackerDb = testEnv.authenticatedContext(ATTACKER_UID).firestore();

    await setDoc(doc(finderDb, 'items/found1'), sampleFoundItem(FINDER_UID));
    await setDoc(doc(claimantDb, 'items/lost1'), sampleLostItem(CLAIMANT_UID));

    const claimId = `found1_${CLAIMANT_UID}`;
    const validClaim = {
      itemId: 'found1',
      itemTitle: 'Black Wireless Earbuds Case',
      claimantUid: CLAIMANT_UID,
      claimantName: 'Mouad',
      finderUid: FINDER_UID,
      answers: ['Green star sticker'],
      status: 'pending',
      createdAt: 1764370001000,
      updatedAt: 1764370001000,
    };

    // Cannot claim a LOST item
    await assertFails(
      setDoc(doc(finderDb, `claims/lost1_${FINDER_UID}`), {
        ...validClaim,
        itemId: 'lost1',
        claimantUid: FINDER_UID,
        finderUid: CLAIMANT_UID,
      }),
    );

    // Finder cannot claim their own found item
    await assertFails(
      setDoc(doc(finderDb, `claims/found1_${FINDER_UID}`), {
        ...validClaim,
        claimantUid: FINDER_UID,
      }),
    );

    // Claimant cannot forge finderUid or pre-set status to accepted
    await assertFails(
      setDoc(doc(claimantDb, `claims/${claimId}`), {
        ...validClaim,
        finderUid: ATTACKER_UID,
      }),
    );
    await assertFails(
      setDoc(doc(claimantDb, `claims/${claimId}`), {
        ...validClaim,
        status: 'accepted',
      }),
    );

    // Valid claim succeeds
    await assertSucceeds(setDoc(doc(claimantDb, `claims/${claimId}`), validClaim));

    // Third user cannot read the claim
    await assertFails(getDoc(doc(attackerDb, `claims/${claimId}`)));

    // Claimant cannot accept their own claim; attacker cannot decide it
    await assertFails(
      updateDoc(doc(claimantDb, `claims/${claimId}`), {
        status: 'accepted',
        updatedAt: 1764370002000,
      }),
    );
    await assertFails(
      updateDoc(doc(attackerDb, `claims/${claimId}`), {
        status: 'accepted',
        updatedAt: 1764370002000,
      }),
    );

    // Finder accepts claim and opens chat atomically
    const batch = writeBatch(finderDb);
    batch.update(doc(finderDb, `claims/${claimId}`), {
      status: 'accepted',
      updatedAt: 1764370003000,
    });
    batch.set(doc(finderDb, `chats/${claimId}`), {
      claimId,
      itemId: 'found1',
      itemTitle: 'Black Wireless Earbuds Case',
      participants: [FINDER_UID, CLAIMANT_UID],
      finderUid: FINDER_UID,
      claimantUid: CLAIMANT_UID,
      status: 'open',
      createdAt: 1764370003000,
      updatedAt: 1764370003000,
    });
    await assertSucceeds(batch.commit());
  });

  it('restricts chat messages to participants and stops writes when blocked or closed', async () => {
    const finderDb = testEnv.authenticatedContext(FINDER_UID).firestore();
    const claimantDb = testEnv.authenticatedContext(CLAIMANT_UID).firestore();
    const attackerDb = testEnv.authenticatedContext(ATTACKER_UID).firestore();
    const claimId = `found1_${CLAIMANT_UID}`;

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'items/found1'), sampleFoundItem(FINDER_UID));
      await setDoc(doc(db, `claims/${claimId}`), {
        itemId: 'found1',
        itemTitle: 'Black Wireless Earbuds Case',
        claimantUid: CLAIMANT_UID,
        claimantName: 'Mouad',
        finderUid: FINDER_UID,
        answers: ['Green star'],
        status: 'accepted',
        createdAt: 1764370000000,
        updatedAt: 1764370001000,
      });
      await setDoc(doc(db, `chats/${claimId}`), {
        claimId,
        itemId: 'found1',
        itemTitle: 'Black Wireless Earbuds Case',
        participants: [FINDER_UID, CLAIMANT_UID],
        finderUid: FINDER_UID,
        claimantUid: CLAIMANT_UID,
        status: 'open',
        createdAt: 1764370001000,
        updatedAt: 1764370001000,
      });
    });

    // Participants can read & write messages; third user is blocked
    await assertSucceeds(
      setDoc(doc(claimantDb, `chats/${claimId}/messages/m1`), {
        senderUid: CLAIMANT_UID,
        text: 'Hi! Can we meet at the library desk?',
        createdAt: 1764370002000,
      }),
    );
    await assertFails(getDoc(doc(attackerDb, `chats/${claimId}`)));
    await assertFails(
      getDoc(doc(attackerDb, `chats/${claimId}/messages/m1`)),
    );
    await assertFails(
      setDoc(doc(attackerDb, `chats/${claimId}/messages/m2`), {
        senderUid: ATTACKER_UID,
        text: 'Intruder message',
        createdAt: 1764370003000,
      }),
    );

    // Sender spoofing blocked
    await assertFails(
      setDoc(doc(claimantDb, `chats/${claimId}/messages/m3`), {
        senderUid: FINDER_UID,
        text: 'Spoofed sender',
        createdAt: 1764370003000,
      }),
    );

    // Blocking chat stops all future messages
    await assertSucceeds(
      updateDoc(doc(claimantDb, `chats/${claimId}`), {
        status: 'blocked',
        blockedBy: CLAIMANT_UID,
        updatedAt: 1764370004000,
      }),
    );
    await assertFails(
      setDoc(doc(finderDb, `chats/${claimId}/messages/m4`), {
        senderUid: FINDER_UID,
        text: 'Message after block',
        createdAt: 1764370005000,
      }),
    );
  });

  it('prevents reverting returned items to active and blocks messages on closed chats', async () => {
    const finderDb = testEnv.authenticatedContext(FINDER_UID).firestore();
    const claimantDb = testEnv.authenticatedContext(CLAIMANT_UID).firestore();
    const claimId = `found2_${CLAIMANT_UID}`;

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'items/found2'), sampleFoundItem(FINDER_UID));
      await setDoc(doc(db, `claims/${claimId}`), {
        itemId: 'found2',
        itemTitle: 'Black Wireless Earbuds Case',
        claimantUid: CLAIMANT_UID,
        claimantName: 'Mouad',
        finderUid: FINDER_UID,
        answers: ['Green star'],
        status: 'accepted',
        createdAt: 1764370000000,
        updatedAt: 1764370001000,
      });
      await setDoc(doc(db, `chats/${claimId}`), {
        claimId,
        itemId: 'found2',
        itemTitle: 'Black Wireless Earbuds Case',
        participants: [FINDER_UID, CLAIMANT_UID],
        finderUid: FINDER_UID,
        claimantUid: CLAIMANT_UID,
        status: 'open',
        createdAt: 1764370001000,
        updatedAt: 1764370001000,
      });
    });

    // Finder closes chat and marks item returned
    await assertSucceeds(
      updateDoc(doc(finderDb, `chats/${claimId}`), {
        status: 'closed',
        updatedAt: 1764370002000,
      }),
    );
    await assertSucceeds(
      updateDoc(doc(finderDb, 'items/found2'), {
        status: 'returned',
        updatedAt: 1764370002000,
      }),
    );

    // Returned item cannot be reverted to active
    await assertFails(
      updateDoc(doc(finderDb, 'items/found2'), {
        status: 'active',
        updatedAt: 1764370003000,
      }),
    );

    // Closed chat rejects messages from both participants
    await assertFails(
      setDoc(doc(claimantDb, `chats/${claimId}/messages/m_closed_1`), {
        senderUid: CLAIMANT_UID,
        text: 'Hello after close',
        createdAt: 1764370003000,
      }),
    );
    await assertFails(
      setDoc(doc(finderDb, `chats/${claimId}/messages/m_closed_2`), {
        senderUid: FINDER_UID,
        text: 'Reply after close',
        createdAt: 1764370003000,
      }),
    );
  });

  it('allows create-only reports for signed-in users and denies reads/updates', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const claimantDb = testEnv.authenticatedContext(CLAIMANT_UID).firestore();
    const reportsCol = collection(claimantDb, 'reports');
    const reportRef = doc(reportsCol, 'r1');

    await assertFails(
      setDoc(doc(anonDb, 'reports/r0'), {
        reporterUid: 'anon',
        targetType: 'item',
        targetId: 'found1',
        reason: 'Spam listing',
        createdAt: 1764370000000,
      }),
    );

    await assertSucceeds(
      setDoc(reportRef, {
        reporterUid: CLAIMANT_UID,
        targetType: 'item',
        targetId: 'found1',
        reason: 'Contains personal student ID details',
        createdAt: 1764370000000,
      }),
    );
    await assertFails(getDoc(reportRef));
    await assertFails(updateDoc(reportRef, { reason: 'Edited' }));
    await assertFails(deleteDoc(reportRef));
  });
});

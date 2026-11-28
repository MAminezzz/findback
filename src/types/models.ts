import type { InferenceSource } from 'firebase/ai';

export type ItemType = 'lost' | 'found';
export type ItemStatus = 'active' | 'returned';

export type ItemCategory =
  | 'electronics'
  | 'keys'
  | 'bags'
  | 'clothing'
  | 'books'
  | 'accessories'
  | 'sports'
  | 'other';

export interface Item {
  id: string;
  ownerUid: string;
  ownerName: string;
  type: ItemType;
  title: string;
  category: ItemCategory;
  color: string;
  description: string;
  campusArea: string;
  date: string;
  status: ItemStatus;
  questions: string[];
  thumbnailDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ItemSecret {
  itemId: string;
  ownerUid: string;
  expectedDetails: string;
  updatedAt: number;
}

export type ClaimStatus = 'pending' | 'accepted' | 'rejected';

export interface Claim {
  id: string;
  itemId: string;
  itemTitle: string;
  claimantUid: string;
  claimantName: string;
  finderUid: string;
  answers: string[];
  status: ClaimStatus;
  createdAt: number;
  updatedAt: number;
}

export type ChatStatus = 'open' | 'blocked' | 'closed';

export interface Chat {
  id: string;
  claimId: string;
  itemId: string;
  itemTitle: string;
  participants: [string, string];
  finderUid: string;
  claimantUid: string;
  status: ChatStatus;
  blockedBy?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  text: string;
  createdAt: number;
}

export interface Report {
  id: string;
  reporterUid: string;
  targetType: 'item' | 'chat';
  targetId: string;
  reason: string;
  createdAt: number;
}

export interface AIResultMeta {
  inferenceSource: InferenceSource | undefined;
  latencyMs: number;
}

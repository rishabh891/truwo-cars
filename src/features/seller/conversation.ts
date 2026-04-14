/**
 * Seller onboarding conversation state + persistence. Mirrors the shape of
 * web src/features/seller/conversation.ts so backend payloads port 1:1.
 */
import { storage, StorageKeys } from '@/lib/storage';
import { SellerConversationState } from './types';

const EMPTY: SellerConversationState = {
  messages: [],
  fields: {},
  stage: 'reg_input',
  inspectionReady: false,
  inspectionStarted: false,
  capturedPhotos: {},
};

export function emptySellerState(): SellerConversationState {
  return { ...EMPTY, fields: {}, messages: [], capturedPhotos: {} };
}

export async function loadSellerState(): Promise<SellerConversationState> {
  const stored = await storage.getJSON<SellerConversationState>(StorageKeys.sellerConversation);
  if (!stored) return emptySellerState();
  return {
    ...emptySellerState(),
    ...stored,
    fields: { ...(stored.fields ?? {}) },
    messages: Array.isArray(stored.messages) ? stored.messages : [],
    capturedPhotos: stored.capturedPhotos ?? {},
  };
}

export async function saveSellerState(state: SellerConversationState): Promise<void> {
  await storage.setJSON(StorageKeys.sellerConversation, state);
}

export async function clearSellerState(): Promise<void> {
  await storage.removeItem(StorageKeys.sellerConversation);
}

export function mergeFields(
  prev: SellerConversationState,
  next: Partial<SellerConversationState['fields']>,
): SellerConversationState {
  return { ...prev, fields: { ...prev.fields, ...next } };
}

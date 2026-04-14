/**
 * In-memory + persisted concierge context for the seller workspace. When a
 * seller taps "continue with truwo" on a listing detail (or a buyer thread),
 * we stash the active listing/buyer pointer here so the concierge screen can
 * pick it up after navigation. Mirrors web `concierge-context.ts`.
 */
import { useEffect, useState } from 'react';
import { storage } from '@/lib/storage';

export interface ConciergeContext {
  kind: 'seller-listing';
  id: string;
  buyerPhone?: string;
  threadKey?: string;
  source?: string;
}

const STORAGE_KEY = 'truwo_seller_concierge_context_v1';

let current: ConciergeContext | null = null;
const listeners = new Set<(ctx: ConciergeContext | null) => void>();

function emit() {
  for (const l of listeners) l(current);
}

export async function hydrateConciergeContext(): Promise<void> {
  const stored = await storage.getJSON<ConciergeContext>(STORAGE_KEY);
  if (stored) {
    current = stored;
    emit();
  }
}

export async function writeConciergeContext(ctx: ConciergeContext): Promise<void> {
  current = ctx;
  await storage.setJSON(STORAGE_KEY, ctx);
  emit();
}

export async function clearConciergeContext(): Promise<void> {
  current = null;
  await storage.removeItem(STORAGE_KEY);
  emit();
}

export function getConciergeContext(): ConciergeContext | null {
  return current;
}

export function useConciergeContext() {
  const [ctx, setCtx] = useState<ConciergeContext | null>(current);

  useEffect(() => {
    let mounted = true;
    listeners.add(setCtx);
    void hydrateConciergeContext().then(() => {
      if (mounted) setCtx(current);
    });
    return () => {
      mounted = false;
      listeners.delete(setCtx);
    };
  }, []);

  return { context: ctx, clearContext: clearConciergeContext };
}

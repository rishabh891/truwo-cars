/**
 * Persistent buyer shortlist + recently-viewed. Ported from
 * web src/features/workspace/local-state.ts.
 */
import { storage, StorageKeys } from '@/lib/storage';

interface LocalState {
  shortlisted_ids: string[];
  recent_ids: string[];
}

const EMPTY: LocalState = { shortlisted_ids: [], recent_ids: [] };

async function read(): Promise<LocalState> {
  const stored = await storage.getJSON<Partial<LocalState>>(StorageKeys.workspaceLocalState);
  return {
    shortlisted_ids: Array.isArray(stored?.shortlisted_ids) ? stored!.shortlisted_ids! : [],
    recent_ids: Array.isArray(stored?.recent_ids) ? stored!.recent_ids! : [],
  };
}

async function write(state: LocalState): Promise<void> {
  await storage.setJSON(StorageKeys.workspaceLocalState, state);
}

export async function getShortlistedIds(): Promise<string[]> {
  return (await read()).shortlisted_ids;
}

export async function getRecentIds(): Promise<string[]> {
  return (await read()).recent_ids;
}

export async function toggleShortlistedId(id: string): Promise<string[]> {
  const state = await read();
  const idx = state.shortlisted_ids.indexOf(id);
  if (idx >= 0) {
    state.shortlisted_ids.splice(idx, 1);
  } else {
    state.shortlisted_ids.unshift(id);
  }
  await write(state);
  return state.shortlisted_ids;
}

export async function rememberRecentId(id: string): Promise<void> {
  const state = await read();
  const filtered = state.recent_ids.filter((x) => x !== id);
  filtered.unshift(id);
  state.recent_ids = filtered.slice(0, 24);
  await write(state);
}

export { EMPTY as EMPTY_LOCAL_STATE };

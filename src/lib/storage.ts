/**
 * Tiny wrapper around AsyncStorage that keeps the same ergonomics as the web
 * app's localStorage accessors. All reads/writes are async; callers that
 * hydrate on mount should live in an effect.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      /* swallow — storage failures are non-fatal */
    }
  },
  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
  async getJSON<T>(key: string): Promise<T | null> {
    const raw = await this.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  async setJSON<T>(key: string, value: T): Promise<void> {
    await this.setItem(key, JSON.stringify(value));
  },
  async multiRemove(keys: string[]): Promise<void> {
    try {
      await AsyncStorage.multiRemove(keys);
    } catch {
      /* ignore */
    }
  },
};

/** Storage keys — kept in one place so we never typo them. */
export const StorageKeys = {
  userPhone: 'user_phone',
  authToken: 'auth_token',
  userId: 'user_id',
  userName: 'user_name',
  userRole: 'user_role',
  userOnboarded: 'user_onboarded',
  // Buyer
  buyerBrief: 'truwo_buyer_brief',
  buyerThread: 'truwo_buyer_thread_v3',
  buyerOnboardingState: 'truwo_onboarding_state_v4',
  // Seller
  sellerConversation: 'truwo_seller_onboarding_state_v2',
  // Workspace local state (shortlists, recents)
  workspaceLocalState: 'truwo_local_state',
} as const;

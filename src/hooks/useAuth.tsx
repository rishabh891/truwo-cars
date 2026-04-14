/**
 * Root auth context. Hydrates from AsyncStorage on mount, validates the
 * token in the background, and exposes login/logout + role/name mutators.
 *
 * Mirrors the shape of web `src/hooks/useAuth.tsx` so call sites port 1:1.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { storage, StorageKeys } from '@/lib/storage';
import {
  AuthServerUser,
  UserRole,
  fetchMe,
  updateMe,
} from '@/features/auth/api';

export interface AuthUser {
  phone: string;
  name: string;
  role: UserRole;
  token: string;
  onboarded: boolean;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (phone: string, token: string, serverUser?: AuthServerUser) => Promise<void>;
  setRole: (role: UserRole) => Promise<void>;
  setName: (name: string) => Promise<void>;
  markOnboarded: () => Promise<void>;
  startNewListing: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Hydrate on mount.
  useEffect(() => {
    (async () => {
      const [phone, token, name, role, onboarded] = await Promise.all([
        storage.getItem(StorageKeys.userPhone),
        storage.getItem(StorageKeys.authToken),
        storage.getItem(StorageKeys.userName),
        storage.getItem(StorageKeys.userRole),
        storage.getItem(StorageKeys.userOnboarded),
      ]);

      if (phone && token) {
        setUser({
          phone,
          token,
          name: name ?? '',
          role: (role as UserRole) ?? '',
          onboarded: onboarded === 'true',
        });

        // Fire-and-forget token validation; clear on 401-like failure.
        fetchMe().then(async (me) => {
          if (!me) return; // network blip — keep local session
          if (me.role && me.role !== role) {
            await storage.setItem(StorageKeys.userRole, me.role);
            setUser((prev) => (prev ? { ...prev, role: me.role as UserRole } : prev));
          }
          if (me.name && me.name !== name) {
            await storage.setItem(StorageKeys.userName, me.name);
            setUser((prev) => (prev ? { ...prev, name: me.name! } : prev));
          }
        });
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(
    async (phone: string, token: string, serverUser?: AuthServerUser) => {
      await Promise.all([
        storage.setItem(StorageKeys.userPhone, phone),
        storage.setItem(StorageKeys.authToken, token),
        serverUser?.id ? storage.setItem(StorageKeys.userId, serverUser.id) : Promise.resolve(),
        serverUser?.name ? storage.setItem(StorageKeys.userName, serverUser.name) : Promise.resolve(),
        serverUser?.role ? storage.setItem(StorageKeys.userRole, serverUser.role) : Promise.resolve(),
      ]);
      setUser({
        phone,
        token,
        name: serverUser?.name ?? '',
        role: (serverUser?.role as UserRole) ?? '',
        onboarded: false,
      });
    },
    [],
  );

  const setRole = useCallback(async (role: UserRole) => {
    await storage.setItem(StorageKeys.userRole, role);
    setUser((prev) => (prev ? { ...prev, role } : prev));
    updateMe({ role }); // fire-and-forget
  }, []);

  const setName = useCallback(async (name: string) => {
    await storage.setItem(StorageKeys.userName, name);
    setUser((prev) => (prev ? { ...prev, name } : prev));
    updateMe({ name });
  }, []);

  const markOnboarded = useCallback(async () => {
    await storage.setItem(StorageKeys.userOnboarded, 'true');
    setUser((prev) => (prev ? { ...prev, onboarded: true } : prev));
  }, []);

  const startNewListing = useCallback(async () => {
    await storage.setItem(StorageKeys.userOnboarded, 'false');
    setUser((prev) => (prev ? { ...prev, onboarded: false } : prev));
  }, []);

  const logout = useCallback(async () => {
    await storage.multiRemove([
      StorageKeys.userPhone,
      StorageKeys.authToken,
      StorageKeys.userId,
      StorageKeys.userName,
      StorageKeys.userRole,
      StorageKeys.userOnboarded,
      StorageKeys.buyerBrief,
      StorageKeys.buyerThread,
      StorageKeys.buyerOnboardingState,
      StorageKeys.sellerConversation,
    ]);
    setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, setRole, setName, markOnboarded, startNewListing, logout }),
    [user, loading, login, setRole, setName, markOnboarded, startNewListing, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}

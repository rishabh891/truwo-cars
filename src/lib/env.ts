/**
 * Centralized access to environment variables + Expo extra config.
 *
 * Prefer EXPO_PUBLIC_* env vars so they're inlined at build time. Fall back
 * to values in app.json "extra" so a hosted build can override without a
 * rebuild via `eas build --profile ...`.
 *
 * Backend layout (mirrors `used-car-buyer/next.config.ts`):
 *   buyerApiUrl  — port 8000  — /api/auth/*, buyer routes
 *   sellerApiUrl — port 8001  — /api/sell/*, /api/voice/* (non-token)
 *   voiceApiUrl  — port 8002  — /api/voice/token only (LiveKit token server)
 */
import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as {
  buyerApiUrl?: string;
  sellerApiUrl?: string;
  voiceApiUrl?: string;
};

function resolve(envValue: string | undefined, extraValue: string | undefined, fallback: string) {
  const v = (envValue && envValue.trim()) || (extraValue && extraValue.trim()) || fallback;
  return v.replace(/\/+$/, '');
}

export const env = {
  buyerApiUrl: resolve(
    process.env.EXPO_PUBLIC_BUYER_API_URL,
    extra.buyerApiUrl,
    'http://45.76.27.93:8000',
  ),
  sellerApiUrl: resolve(
    process.env.EXPO_PUBLIC_SELLER_API_URL,
    extra.sellerApiUrl,
    'http://45.76.27.93:8001',
  ),
  voiceApiUrl: resolve(
    process.env.EXPO_PUBLIC_VOICE_API_URL,
    extra.voiceApiUrl,
    'http://45.76.27.93:8002',
  ),
};

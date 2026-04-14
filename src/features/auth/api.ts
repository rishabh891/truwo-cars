/**
 * Auth feature API — OTP send/verify + /me.
 */
import { api, ApiError } from '@/lib/api';

export type UserRole = 'buyer' | 'seller' | '';

export interface AuthServerUser {
  id?: string;
  phone?: string;
  name?: string;
  role?: UserRole;
}

export interface SendOtpResponse {
  success?: boolean;
  message?: string;
  error?: string;
  debug_otp?: string;
}

export interface VerifyOtpResponse {
  success?: boolean;
  token?: string;
  user?: AuthServerUser;
  error?: string;
  detail?: string;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function sendOtp(phone: string): Promise<SendOtpResponse> {
  // Retry once on transient failure, matching web behaviour.
  try {
    return await api.post<SendOtpResponse>('/api/auth/send-otp', { phone });
  } catch (err) {
    if (err instanceof ApiError && err.status === 0) {
      await sleep(350);
      return await api.post<SendOtpResponse>('/api/auth/send-otp', { phone });
    }
    throw err;
  }
}

export async function verifyOtp(phone: string, otp: string): Promise<VerifyOtpResponse> {
  return api.post<VerifyOtpResponse>('/api/auth/verify-otp', { phone, otp });
}

export async function fetchMe(): Promise<AuthServerUser | null> {
  try {
    return await api.get<AuthServerUser>('/api/auth/me');
  } catch {
    return null;
  }
}

export async function updateMe(patch: { role?: UserRole; name?: string }): Promise<void> {
  try {
    await api.put('/api/auth/me', patch);
  } catch {
    /* non-fatal — context stays source of truth */
  }
}

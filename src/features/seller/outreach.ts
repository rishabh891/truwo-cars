/**
 * Seller outreach API — wraps the inquiry inbox + per-thread message
 * actions used on the seller side. Mirrors the web app's `/api/outreach`
 * endpoints; we route under `/api/sell/outreach/*` so the Expo client lands
 * on the same seller backend the rest of the seller surface uses.
 *
 * All calls are tolerant: unreachable backend → empty array / null. The
 * UI handles the empty case so a degraded backend doesn't break the app.
 */
import { api } from '@/lib/api';

export type OutreachStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'replied'
  | 'analyzed'
  | 'conversing'
  | 'no_response'
  | 'failed';

export type ConversationStage =
  | 'initial_outreach'
  | 'gathering_info'
  | 'negotiating'
  | 'scheduling_visit'
  | 'completed'
  | 'paused';

export interface OutreachMessage {
  direction: 'outbound' | 'inbound';
  content: string;
  timestamp: string;
  source?: 'ai' | 'manual' | 'seller';
}

export interface SellerOutreach {
  id: string;
  car_id: string;
  car_label?: string;
  seller_phone?: string;
  buyer_phone?: string;
  status: OutreachStatus;
  outreach_message?: string | null;
  messages?: OutreachMessage[];
  sent_at?: string | null;
  replied_at?: string | null;
  created_at?: string;
  ai_enabled?: boolean;
  conversation_stage?: ConversationStage;
  info_gathered?: Record<string, unknown>;
  negotiation_target?: number | null;
}

export interface PendingApproval {
  outreach_id: string;
  car_id: string;
  car_label: string;
  seller_phone?: string;
  draft_reply?: string;
  approval_requested_at?: string | null;
  visit_date?: string | null;
  visit_time?: string | null;
  visit_location?: string | null;
  agreed_summary?: string | null;
  asking_price?: string | null;
  message_count?: number;
  last_messages?: OutreachMessage[];
}

const SAFE: never[] = [];

export async function fetchOutreachInbox(
  status?: OutreachStatus,
): Promise<SellerOutreach[]> {
  try {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await api.get<SellerOutreach[]>(`/api/sell/outreach${qs}`);
    return Array.isArray(res) ? res : SAFE;
  } catch {
    return SAFE;
  }
}

export async function fetchOutreachThread(id: string): Promise<SellerOutreach | null> {
  try {
    return await api.get<SellerOutreach>(`/api/sell/outreach/${id}`);
  } catch {
    return null;
  }
}

export async function sendOutreachMessage(
  id: string,
  content: string,
): Promise<SellerOutreach | null> {
  try {
    return await api.post<SellerOutreach>(`/api/sell/outreach/${id}/send-manual`, {
      content,
    });
  } catch {
    return null;
  }
}

export async function pauseOutreachAi(id: string): Promise<void> {
  try {
    await api.post(`/api/sell/outreach/${id}/pause-ai`);
  } catch {
    /* tolerate */
  }
}

export async function resumeOutreachAi(id: string): Promise<void> {
  try {
    await api.post(`/api/sell/outreach/${id}/resume-ai`);
  } catch {
    /* tolerate */
  }
}

export async function fetchPendingApprovals(): Promise<PendingApproval[]> {
  try {
    const res = await api.get<PendingApproval[]>(
      '/api/sell/outreach/pending-approvals',
    );
    return Array.isArray(res) ? res : SAFE;
  } catch {
    return SAFE;
  }
}

export async function approveVisit(id: string, customReply?: string): Promise<void> {
  try {
    await api.post(`/api/sell/outreach/${id}/approve-visit`, {
      custom_reply: customReply,
    });
  } catch {
    /* tolerate */
  }
}

export async function rejectVisit(
  id: string,
  reason?: string,
  counterMessage?: string,
): Promise<void> {
  try {
    await api.post(`/api/sell/outreach/${id}/reject-visit`, {
      reason,
      counter_message: counterMessage,
    });
  } catch {
    /* tolerate */
  }
}

export function maskPhone(phone?: string): string {
  if (!phone) return '—';
  if (phone.length < 4) return phone;
  return `••• ${phone.slice(-4)}`;
}

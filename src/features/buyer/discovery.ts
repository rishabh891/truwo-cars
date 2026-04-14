/**
 * Buyer discovery API — recommendations, search results, and verified
 * listings. Mirrors the web app's `/api/recommendations`, `/api/search`,
 * `/api/cars`, and `/api/verified-listings` endpoints, but uses the
 * `/api/buyer/*` prefix so the Expo client lands on the same buyer backend
 * the rest of the app already talks to.
 *
 * All calls are header-authenticated via `X-Phone` (set by `api`), so no
 * profile_id query parameter is required from the client.
 */
import { api } from '@/lib/api';
import type { BuyerListing } from './types';

export interface Recommendation {
  id: string;
  car_id: string;
  rank: number;
  score: number;
  reasoning?: string | null;
  pros?: string[];
  cons?: string[];
  value_score?: number | null;
  condition_score?: number | null;
  car?: BuyerListing | null;
}

export interface SearchRun {
  id: string;
  status:
    | 'pending'
    | 'scraping'
    | 'deduplicating'
    | 'ranking'
    | 'revealing_phones'
    | 'completed'
    | 'failed';
  sources_queried?: string[];
  listings_found?: number;
  cars_recommended?: number;
  error_message?: string | null;
  started_at?: string;
  completed_at?: string | null;
}

export interface VerifiedListing extends BuyerListing {
  best_price?: number | null;
  variant?: string | null;
  truwo_verified?: {
    asking_price?: number;
    service_history?: string;
    accident_history?: string;
    insurance_status?: string;
    reason_for_selling?: string;
    seller_notes?: string;
  };
  benchmark?: {
    benchmark_price?: number;
    deal_rating?: string;
    price_diff_pct?: number;
  } | null;
}

const SAFE_EMPTY: never[] = [];

export async function fetchRecommendations(): Promise<Recommendation[]> {
  try {
    const res = await api.get<Recommendation[]>('/api/buyer/recommendations');
    return Array.isArray(res) ? res : SAFE_EMPTY;
  } catch {
    return SAFE_EMPTY;
  }
}

export async function refreshRecommendations(): Promise<Recommendation[]> {
  try {
    const res = await api.post<Recommendation[]>('/api/buyer/recommendations/refresh');
    return Array.isArray(res) ? res : SAFE_EMPTY;
  } catch {
    return SAFE_EMPTY;
  }
}

export async function startSearch(): Promise<SearchRun | null> {
  try {
    return await api.post<SearchRun>('/api/buyer/search');
  } catch {
    return null;
  }
}

export async function getSearchStatus(searchId: string): Promise<SearchRun | null> {
  try {
    return await api.get<SearchRun>(`/api/buyer/search/${searchId}/status`);
  } catch {
    return null;
  }
}

export async function fetchSearchCars(searchId?: string): Promise<BuyerListing[]> {
  try {
    const qs = searchId ? `?search_run_id=${encodeURIComponent(searchId)}` : '';
    const res = await api.get<BuyerListing[]>(`/api/buyer/cars${qs}`);
    return Array.isArray(res) ? res : SAFE_EMPTY;
  } catch {
    return SAFE_EMPTY;
  }
}

export async function fetchVerifiedListings(limit = 30): Promise<VerifiedListing[]> {
  try {
    const res = await api.get<VerifiedListing[]>(
      `/api/buyer/verified-listings?limit=${limit}`,
    );
    return Array.isArray(res) ? res : SAFE_EMPTY;
  } catch {
    return SAFE_EMPTY;
  }
}

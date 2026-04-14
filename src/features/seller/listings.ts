/**
 * Seller listings API helpers — wraps the seller backend endpoints used by
 * the concierge / listings / detail screens.
 */
import { api } from '@/lib/api';
import type { SellerListingDetail, SellerListingSummary } from './types';

export async function fetchSellerListings(phone: string): Promise<SellerListingSummary[]> {
  try {
    const res = await api.get<SellerListingSummary[]>(
      `/api/sell/workspace/listings?phone=${encodeURIComponent(phone)}`,
    );
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function fetchSellerListingDetail(
  listingId: string,
  buyerPhone?: string,
): Promise<SellerListingDetail | null> {
  try {
    const qs = buyerPhone ? `?buyer_phone=${encodeURIComponent(buyerPhone)}` : '';
    const res = await api.get<SellerListingDetail>(
      `/api/sell/workspace/listings/${listingId}${qs}`,
    );
    return res ?? null;
  } catch {
    return null;
  }
}

export async function enhanceListingPhotos(listingId: string): Promise<void> {
  try {
    await api.post(`/api/sell/listing/${listingId}/enhance-photos`);
  } catch {
    /* tolerate */
  }
}

export function formatPrice(value?: number): string {
  if (!value) return '—';
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return `₹${value.toLocaleString('en-IN')}`;
}

/**
 * Buyer-side shared types. Kept loose (lots of optional fields) because the
 * backend response shapes evolve and we render best-effort in the UI.
 */
export interface BuyerListing {
  id: string;
  title?: string;
  make?: string;
  model?: string;
  year?: number;
  price?: number;
  kms_driven?: number;
  fuel_type?: string;
  transmission?: string;
  num_owners?: number;
  city?: string;
  photo_urls?: string[];
  is_verified?: boolean;
  trust_tier?: string;
  match_explanation?: string;
}

export interface BuyerConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface InventoryContext {
  criteria?: Record<string, unknown>;
  page?: number;
  has_more?: boolean;
}

export interface QuotedContext {
  carId: string;
  title: string;
  price?: number;
  photoUrl?: string;
}

export interface BuyerMessage {
  id: string;
  role: 'user' | 'truwo';
  text: string;
  cars?: BuyerListing[];
  actions?: Array<{ label: string; path?: string }>;
  matchExplanation?: string;
  quotedContext?: QuotedContext;
}

export interface BuyerBrief {
  name?: string;
  profileId?: string;
  budgetMin?: number;
  budgetMax?: number;
  makes?: string[];
  models?: string[];
  fuelTypes?: string[];
  transmissions?: string[];
  cities?: string[];
  useCase?: string;
  maxKms?: number;
  maxOwners?: number;
}

export interface BuyerCarDetailResponse {
  id: string;
  title?: string;
  year?: number;
  kms_driven?: number;
  fuel_type?: string;
  transmission?: string;
  num_owners?: number;
  city?: string;
  price?: number;
  photo_urls?: string[];
  is_verified?: boolean;
  trust_summary?: string[];
  seller?: {
    name?: string;
    phone?: string;
    why_selling?: string;
    notes?: string;
    service_history?: string;
    accident_history?: string;
    insurance?: string;
    benchmark?: string;
  };
  platform_data?: Array<{ platform: string; price?: number; url?: string }>;
}

/**
 * Seller-side shared types.
 */
export type FlowStage =
  | 'reg_input'
  | 'voice_chat'
  | 'camera_intro'
  | 'photo_capture'
  | 'publishing'
  | 'done';

export interface SellerConversationMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  mode?: 'chat' | 'camera_help' | 'publishing_help';
}

export interface SellerConversationFields {
  name?: string;
  car_make?: string;
  car_model?: string;
  car_year?: number;
  kms_driven?: number;
  fuel_type?: string;
  city?: string;
  asking_price?: number;
  reason_for_selling?: string;
  variant?: string;
  transmission?: string;
  num_owners?: number;
  registration_state?: string;
  color?: string;
  insurance_status?: string;
  seller_note?: string;
}

export interface SellerConversationState {
  messages: SellerConversationMessage[];
  fields: SellerConversationFields;
  stage: FlowStage;
  inspectionReady: boolean;
  inspectionStarted: boolean;
  sessionId?: string;
  inspectionId?: string;
  capturedPhotos: Record<string, string>;
}

export interface VehicleLookupResponse {
  found?: boolean;
  car_make?: string;
  car_model?: string;
  car_year?: number;
  fuel_type?: string;
  color?: string;
  registration_state?: string;
  city?: string;
}

export interface SellerOnboardingTurnResponse {
  assistant_text?: string;
  extracted_fields?: SellerConversationFields;
  phase1_complete?: boolean;
  inspection_ready?: boolean;
  stage_hint?: FlowStage;
}

export interface InspectionStartResponse {
  inspection_id?: string;
  session_id?: string;
}

export interface InspectionUploadResponse {
  url?: string;
  photo_url?: string;
}

export interface InspectionTriageFinding {
  severity: 'red_flag' | 'flag' | 'concern' | 'good';
  finding: string;
}

export interface InspectionTriageResponse {
  findings?: InspectionTriageFinding[];
}

export interface SellerListingSummary {
  listing_id: string;
  title?: string;
  make?: string;
  model?: string;
  year?: number;
  hero_photo?: string;
  state?: string;
  inspection_status?: string;
  published?: boolean;
  inquiry_count?: number;
  view_count?: number;
  asking_price?: number;
  truwo_price?: number;
}

export interface SellerListingDetail {
  summary: SellerListingSummary;
  detail?: {
    car?: {
      year?: number;
      make?: string;
      model?: string;
      variant?: string;
      fuel_type?: string;
      transmission?: string;
      city?: string;
      kms_driven?: number;
    };
    seller_note?: string;
    reason_for_selling?: string;
    verification?: {
      inspection_type?: string;
      identity_platform?: string;
    };
  };
  inquiries?: Array<{
    buyer_phone?: string;
    buyer_name?: string;
    thread_key?: string;
    intent?: string;
    latest_message?: string;
    created_at?: string;
  }>;
}

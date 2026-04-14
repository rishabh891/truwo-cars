/**
 * Guided-inspection shot manifest. 21 total across 5 phases. Ported from
 * web src/app/onboarding/seller/page.tsx shot definitions.
 */
export interface InspectionShot {
  key: string;
  phase: InspectionPhase;
  label: string;
  prompt: string;
  tip: string;
}

export type InspectionPhase = 'exterior' | 'engine' | 'interior' | 'tyres' | 'documents';

export const PHASE_ORDER: InspectionPhase[] = [
  'exterior',
  'engine',
  'interior',
  'tyres',
  'documents',
];

export const PHASE_LABELS: Record<InspectionPhase, string> = {
  exterior: 'exterior',
  engine: 'engine',
  interior: 'interior',
  tyres: 'tyres',
  documents: 'documents',
};

export const SHOTS: InspectionShot[] = [
  // Exterior — 8
  { key: 'ext_front', phase: 'exterior', label: 'front', prompt: 'straight-on front of the car', tip: 'stand 2m back, car centered' },
  { key: 'ext_rear', phase: 'exterior', label: 'rear', prompt: 'straight-on rear of the car', tip: 'number plate visible' },
  { key: 'ext_front_left', phase: 'exterior', label: 'front-left', prompt: 'front-left 3/4 angle', tip: 'catch the headlight + wheel' },
  { key: 'ext_front_right', phase: 'exterior', label: 'front-right', prompt: 'front-right 3/4 angle', tip: 'catch the headlight + wheel' },
  { key: 'ext_rear_left', phase: 'exterior', label: 'rear-left', prompt: 'rear-left 3/4 angle', tip: 'tail light + wheel in frame' },
  { key: 'ext_rear_right', phase: 'exterior', label: 'rear-right', prompt: 'rear-right 3/4 angle', tip: 'tail light + wheel in frame' },
  { key: 'ext_left_side', phase: 'exterior', label: 'left side', prompt: 'full left profile', tip: 'whole car edge to edge' },
  { key: 'ext_right_side', phase: 'exterior', label: 'right side', prompt: 'full right profile', tip: 'whole car edge to edge' },

  // Engine — 3
  { key: 'eng_bay', phase: 'engine', label: 'engine bay', prompt: 'bonnet open, wide shot of the bay', tip: 'plenty of light, no glare' },
  { key: 'eng_oil_cap', phase: 'engine', label: 'oil cap', prompt: 'underside of the oil cap', tip: 'unscrew, show inside' },
  { key: 'eng_coolant', phase: 'engine', label: 'coolant reservoir', prompt: 'coolant reservoir + level line', tip: 'close enough to read markings' },

  // Interior — 6
  { key: 'int_dashboard', phase: 'interior', label: 'dashboard', prompt: 'full dash + steering in frame', tip: 'from driver door' },
  { key: 'int_front_seats', phase: 'interior', label: 'front seats', prompt: 'both front seats', tip: 'rear door open, shoot forward' },
  { key: 'int_rear_seats', phase: 'interior', label: 'rear seats', prompt: 'full rear bench', tip: 'from outside, door open' },
  { key: 'int_odometer', phase: 'interior', label: 'odometer', prompt: 'odometer reading', tip: 'ignition on, numbers sharp' },
  { key: 'int_steering', phase: 'interior', label: 'steering wheel', prompt: 'steering wheel close up', tip: 'centre logo visible' },
  { key: 'int_boot', phase: 'interior', label: 'boot', prompt: 'boot open, empty if possible', tip: 'show the spare cover' },

  // Tyres — 4
  { key: 'tyre_fl', phase: 'tyres', label: 'front-left tyre', prompt: 'front-left tyre, tread side', tip: 'close enough to read DOT' },
  { key: 'tyre_fr', phase: 'tyres', label: 'front-right tyre', prompt: 'front-right tyre, tread side', tip: 'close enough to read DOT' },
  { key: 'tyre_rl', phase: 'tyres', label: 'rear-left tyre', prompt: 'rear-left tyre, tread side', tip: 'close enough to read DOT' },
  { key: 'tyre_rr', phase: 'tyres', label: 'rear-right tyre', prompt: 'rear-right tyre, tread side', tip: 'close enough to read DOT' },

  // Documents — 3
  { key: 'doc_rc_front', phase: 'documents', label: 'RC front', prompt: 'RC card, front side, flat', tip: 'no glare, all text readable' },
  { key: 'doc_rc_back', phase: 'documents', label: 'RC back', prompt: 'RC card, back side, flat', tip: 'no glare, all text readable' },
  { key: 'doc_insurance', phase: 'documents', label: 'insurance', prompt: 'insurance certificate, flat', tip: 'dates clearly visible' },
];

export function shotsByPhase(phase: InspectionPhase): InspectionShot[] {
  return SHOTS.filter((s) => s.phase === phase);
}

export const TOTAL_SHOTS = SHOTS.length;

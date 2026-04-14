/**
 * Indian phone number helpers — ported 1:1 from web src/features/auth/utils.ts.
 */
export function normalizeIndianPhone(value: string): string {
  const digits = (value || '').replace(/\D+/g, '');
  // Strip a leading "91" if someone types their full country code.
  if (digits.startsWith('91') && digits.length > 10) {
    return digits.slice(2, 12);
  }
  return digits.slice(0, 10);
}

export function toIndianE164(value: string): string {
  const d = normalizeIndianPhone(value);
  if (d.length !== 10) return '';
  return `+91${d}`;
}

export function formatIndianPhone(value: string): string {
  const d = normalizeIndianPhone(value);
  if (d.length !== 10) return value || '';
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

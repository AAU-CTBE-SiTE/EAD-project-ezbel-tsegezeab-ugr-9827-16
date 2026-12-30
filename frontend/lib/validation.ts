/**
 * Reusable client-side validation & normalization helpers.
 * These complement (and never replace) Spring Boot Bean Validation (@Valid).
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_PHONE_RAW = /^[\d+\s()\-.]+$/;
const ETH_INTERNATIONAL = /^\+251[1-9]\d{8}$/;
const ETH_LOCAL_MOBILE = /^0[79]\d{8}$/;
const ETH_LOCAL_LANDLINE = /^0(?:11|22|25|33|46|47|57|58)\d{7}$/;
const E164_GENERAL = /^\+[1-9]\d{6,14}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Normalizes valid Ethiopian and international phone numbers to canonical E.164 format.
 * Returns null if the input is invalid.
 */
export function normalizePhone(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed || !ALLOWED_PHONE_RAW.test(trimmed)) {
    return null;
  }

  let compact = trimmed.replace(/[\s()\-.]/g, "");

  // Only a single leading '+' is allowed
  if (compact.indexOf("+", 1) >= 0) {
    return null;
  }

  // Convert international 00 prefix to +
  if (compact.startsWith("00")) {
    compact = `+${compact.slice(2)}`;
  }

  // Ethiopian local mobile (09XXXXXXXX, 07XXXXXXXX) or landline (011XXXXXXX, etc.)
  if (ETH_LOCAL_MOBILE.test(compact) || ETH_LOCAL_LANDLINE.test(compact)) {
    return `+251${compact.slice(1)}`;
  }

  // Ethiopian number without '+' (2519XXXXXXXX, 2517XXXXXXXX, 25111XXXXXXX)
  if (compact.startsWith("251") && compact.length === 12) {
    compact = `+${compact}`;
  }

  // Ethiopian international numbers must be strictly +251 + 9 digits
  if (compact.startsWith("+251")) {
    return ETH_INTERNATIONAL.test(compact) ? compact : null;
  }

  // Standard international E.164 (+countryCode + subscriber digits, 7-15 total digits)
  return E164_GENERAL.test(compact) ? compact : null;
}

export function isValidPhone(phone: string): boolean {
  return normalizePhone(phone) !== null;
}

export function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}

/**
 * Returns today's local calendar date formatted as YYYY-MM-DD.
 */
export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns the calendar day immediately after the given YYYY-MM-DD string.
 */
export function getNextDayIso(dateStr: string): string {
  const parsed = parseLocalIsoDate(dateStr);
  if (!parsed) return getTodayIso();
  parsed.setDate(parsed.getDate() + 1);
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD string strictly in local calendar time (avoids UTC shift bugs).
 */
export function parseLocalIsoDate(dateStr: string): Date | null {
  const match = ISO_DATE_REGEX.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidDateRange(checkIn: string, checkOut: string): boolean {
  if (!checkIn || !checkOut) return false;
  const start = parseLocalIsoDate(checkIn);
  const end = parseLocalIsoDate(checkOut);
  if (!start || !end) {
    return false;
  }
  return end.getTime() > start.getTime();
}

export function isNotPastDate(dateStr: string): boolean {
  const date = parseLocalIsoDate(dateStr);
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date.getTime() >= today.getTime();
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseIsoDateParts(
  value: string | null | undefined,
): {year: number; month: number; day: number; iso: string} | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  // Verify calendar validity (e.g. reject 2026-02-30) in UTC so timezones never shift dates.
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }

  return {year, month, day, iso: trimmed};
}

export function isValidIsoDate(value: string | null | undefined): boolean {
  return parseIsoDateParts(value) !== null;
}

export function normalizeEventDateInput(value: unknown): {
  valid: boolean;
  iso: string | null;
} {
  if (value === undefined || value === null) {
    return {valid: true, iso: null};
  }
  if (typeof value !== 'string') {
    return {valid: false, iso: null};
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return {valid: true, iso: null};
  }
  const parts = parseIsoDateParts(trimmed);
  if (!parts) {
    return {valid: false, iso: null};
  }
  return {valid: true, iso: parts.iso};
}

/**
 * Formats an event start date and optional end date (both YYYY-MM-DD) for display.
 * Examples:
 * - Single day: "21 December 2026"
 * - Same month/year: "21–23 December 2026"
 * - Different month, same year: "28 November–2 December 2026"
 * - Different year: "30 December 2026–2 January 2027"
 * Returns "" when no valid start date is present.
 */
export function formatEventDateRange(
  startDate: string | null | undefined,
  endDate?: string | null | undefined,
): string {
  const start = parseIsoDateParts(startDate);
  if (!start) return '';

  const startMonth = MONTH_NAMES[start.month - 1];
  const end = parseIsoDateParts(endDate);

  if (!end || end.iso <= start.iso) {
    return `${start.day} ${startMonth} ${start.year}`;
  }

  const endMonth = MONTH_NAMES[end.month - 1];

  if (start.year === end.year && start.month === end.month) {
    return `${start.day}–${end.day} ${startMonth} ${start.year}`;
  }

  if (start.year === end.year) {
    return `${start.day} ${startMonth}–${end.day} ${endMonth} ${start.year}`;
  }

  return `${start.day} ${startMonth} ${start.year}–${end.day} ${endMonth} ${end.year}`;
}

export function getEventDateTimeAttr(startDate: string | null | undefined): string | undefined {
  const start = parseIsoDateParts(startDate);
  return start ? start.iso : undefined;
}

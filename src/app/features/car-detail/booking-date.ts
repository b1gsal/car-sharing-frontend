/** Date helpers for booking. All values are ISO yyyy-MM-dd in the browser's local calendar. */

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + days));
}

/** Whole days between two ISO dates (UTC math avoids DST off-by-one). */
export function daysBetween(fromIso: string, toIso: string): number {
  const utc = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(toIso) - utc(fromIso)) / 86_400_000);
}

/**
 * Mirrors PaymentServiceImpl.calculateAmountToPay for type PAYMENT:
 * dailyFee × max(1, days between rental date and return date).
 */
export function billableDays(rentalIso: string, returnIso: string): number {
  return Math.max(1, daysBetween(rentalIso, returnIso));
}

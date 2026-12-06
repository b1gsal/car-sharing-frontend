import { PaymentResponseDto, PaymentType, RentalResponseDto } from '../../core/models';
import { billableDays, daysBetween } from '../car-detail/booking-date';

/** Must match payment.fine.multiplier on the backend (application.properties). */
export const FINE_MULTIPLIER = 2;

export type RentalState = 'active' | 'due-today' | 'overdue' | 'returned' | 'returned-late';

export function rentalState(r: RentalResponseDto, today: string): RentalState {
  if (r.actualReturnDate) return r.actualReturnDate > r.returnDate ? 'returned-late' : 'returned';
  if (today > r.returnDate) return 'overdue';
  if (today === r.returnDate) return 'due-today';
  return 'active';
}

/** Days past the due date: up to today while active, up to the actual return once returned. */
export function overdueDays(r: RentalResponseDto, today: string): number {
  const end = r.actualReturnDate ?? today;
  return Math.max(0, daysBetween(r.returnDate, end));
}

/** Mirrors PaymentServiceImpl.calculateAmountToPay. */
export function rentalCost(r: RentalResponseDto, dailyFee: number): number {
  return Number(dailyFee) * billableDays(r.rentalDate, r.returnDate);
}

export function lateFee(r: RentalResponseDto, dailyFee: number, today: string): number {
  return Number(dailyFee) * overdueDays(r, today) * FINE_MULTIPLIER;
}

/** Latest payment of a type for a rental (payments arrive newest first). */
export function paymentFor(
  payments: readonly PaymentResponseDto[],
  rentalId: number,
  type: PaymentType,
): PaymentResponseDto | null {
  return payments.find((p) => p.rentalId === rentalId && p.type === type) ?? null;
}

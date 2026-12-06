import { RentalResponseDto } from '../../core/models';
import { lateFee, overdueDays, paymentFor, rentalCost, rentalState } from './rental-math';

const rental = (over: Partial<RentalResponseDto> = {}): RentalResponseDto => ({
  id: 1, rentalDate: '2026-12-01', returnDate: '2026-12-04', actualReturnDate: null, carId: 7, userId: 3, ...over,
});

describe('rental math', () => {
  it('derives the state from dates', () => {
    expect(rentalState(rental(), '2026-12-02')).toBe('active');
    expect(rentalState(rental(), '2026-12-04')).toBe('due-today');
    expect(rentalState(rental(), '2026-12-06')).toBe('overdue');
    expect(rentalState(rental({ actualReturnDate: '2026-12-04' }), '2026-12-09')).toBe('returned');
    expect(rentalState(rental({ actualReturnDate: '2026-12-06' }), '2026-12-09')).toBe('returned-late');
  });

  it('counts overdue days until today, or until the actual return', () => {
    expect(overdueDays(rental(), '2026-12-06')).toBe(2);
    expect(overdueDays(rental({ actualReturnDate: '2026-12-05' }), '2026-12-20')).toBe(1);
    expect(overdueDays(rental(), '2026-12-03')).toBe(0);
  });

  it('prices the rental and the late fee like the backend', () => {
    expect(rentalCost(rental(), 129)).toBe(387);
    expect(rentalCost(rental({ returnDate: '2026-12-01' }), 129)).toBe(129);
    expect(lateFee(rental({ actualReturnDate: '2026-12-06' }), 129, '2026-12-09')).toBe(516);
  });

  it('finds the newest payment of a type', () => {
    const p = (id: number, type: 'PAYMENT' | 'FINE', rentalId = 1) =>
      ({ id, type, rentalId, status: 'PAID', sessionId: '', sessionUrl: '', amountToPay: 1 }) as const;
    expect(paymentFor([p(9, 'FINE'), p(5, 'PAYMENT'), p(2, 'PAYMENT')], 1, 'PAYMENT')?.id).toBe(5);
    expect(paymentFor([p(9, 'FINE', 2)], 1, 'FINE')).toBeNull();
  });
});

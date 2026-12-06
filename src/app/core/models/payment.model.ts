/** Mirrors Payment.Status */
export type PaymentStatus = 'PENDING' | 'PAID' | 'EXPIRED';
/** Mirrors Payment.Type */
export type PaymentType = 'PAYMENT' | 'FINE';

/** PaymentRequestDto */
export interface PaymentRequestDto {
  rentalId: number;
  type: PaymentType;
}

/** PaymentResponseDto */
export interface PaymentResponseDto {
  id: number;
  status: PaymentStatus;
  type: PaymentType;
  rentalId: number;
  sessionUrl: string;
  sessionId: string;
  amountToPay: number;
}

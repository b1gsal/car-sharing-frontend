/** RentalRequestDto — rentalDate is set by the server to today */
export interface RentalRequestDto {
  /** ISO date yyyy-MM-dd, today or later */
  returnDate: string;
  carId: number;
}

/** RentalResponseDto */
export interface RentalResponseDto {
  id: number;
  rentalDate: string;
  returnDate: string;
  actualReturnDate: string | null;
  carId: number;
  userId: number;
}

export interface RentalFilter {
  userId?: number | null;
  isActive?: boolean | null;
}

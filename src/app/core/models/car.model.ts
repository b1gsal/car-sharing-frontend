/** Mirrors com.github.b1gsal.carsharingservice.model.Type */
export type CarType = 'SUV' | 'SEDAN' | 'HATCHBACK' | 'UNIVERSAL';
export const CAR_TYPES: readonly CarType[] = ['SUV', 'SEDAN', 'HATCHBACK', 'UNIVERSAL'];

/** CarResponseDto */
export interface CarResponseDto {
  id: number;
  model: string;
  brand: string;
  type: CarType;
  dailyFee: number;
  inventory: number;
  /** Path on the API, e.g. /images/{key}.png; null when the car has no image */
  imageUrl: string | null;
}

/** CarRequestDto — all fields required */
export interface CarRequestDto {
  model: string;
  brand: string;
  type: CarType;
  dailyFee: number;
  inventory: number;
}

/** CarUpdateDto — partial update (PUT/PATCH /cars/{id}) */
export type CarUpdateDto = Partial<CarRequestDto>;

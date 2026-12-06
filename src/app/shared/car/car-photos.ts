import { CarResponseDto, CarType } from '../../core/models';

/**
 * Frontend-only photo mapping — the Car DTO has no image field.
 * Drop files into /public/cars and register them here. Only list files that exist,
 * so the browser never requests a missing image; anything unmapped renders the
 * type silhouette instead.
 *
 * Lookup order: "brand model" → "brand" → type.
 */
const BY_MODEL: Record<string, string> = {
  // 'porsche cayenne': 'cars/porsche-cayenne.jpg',
};

const BY_BRAND: Record<string, string> = {
  // porsche: 'cars/porsche.jpg',
};

const BY_TYPE: Partial<Record<CarType, string>> = {
  // SUV: 'cars/suv.jpg',
};

const key = (s: string) => s.trim().toLowerCase();

export function carPhoto(car: Pick<CarResponseDto, 'brand' | 'model' | 'type'>): string | null {
  return (
    BY_MODEL[`${key(car.brand)} ${key(car.model)}`] ??
    BY_BRAND[key(car.brand)] ??
    BY_TYPE[car.type] ??
    null
  );
}

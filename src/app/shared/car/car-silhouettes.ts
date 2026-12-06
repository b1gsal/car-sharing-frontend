import { CarType } from '../../core/models';

/**
 * Side profiles on a 400×160 canvas, front to the right. Every tyre touches the ground at y=147, so
 * all four types share one baseline; each type has its own wheelbase and wheel size, so a short
 * hatchback and a tall SUV read as such next to a sedan or an estate.
 */
export interface Silhouette {
  body: string;
  glass: string;
  /** Front light position for the amber running-light stroke */
  light: [number, number, number, number];
  /** Rear and front axle x positions; the body's wheel arches are centred on them */
  axles: [number, number];
  /** Tyre radius and centre height (cy = 147 - r) */
  wheel: { r: number; cy: number };
}

export const SILHOUETTES: Record<CarType, Silhouette> = {
  // Three boxes: bonnet, cabin, and a separate boot deck behind a sloped rear window
  SEDAN: {
    body: 'M30 122 C30 110 31 100 36 96 L112 91 C124 74 140 62 162 60 L224 59 C246 60 266 72 290 89 L356 94 C370 96 378 104 378 114 L378 122 C378 125 376 127 372 127 L333 127 A28 28 0 0 0 277 127 L123 127 A28 28 0 0 0 67 127 L36 127 C32 127 30 125 30 122 Z',
    glass: 'M124 89 C134 75 148 67 166 66 L222 66 C240 67 258 76 276 89 Z',
    light: [362, 99, 376, 101],
    wheel: { r: 22, cy: 125 },
    axles: [95, 305],
  },
  // Tall, upright and high off the ground, with a near-vertical tailgate
  SUV: {
    body: 'M38 110 L40 64 C41 50 46 40 56 36 C62 33 68 32 78 32 L232 31 C252 32 270 46 288 64 L356 70 C368 72 376 80 376 92 L376 110 C376 114 374 116 370 116 L333 116 A33 33 0 0 0 267 116 L133 116 A33 33 0 0 0 67 116 L44 116 C40 116 38 114 38 110 Z',
    glass: 'M58 62 L62 49 C64 43 70 40 80 40 L226 39 C244 40 258 50 270 62 Z',
    light: [360, 78, 374, 81],
    wheel: { r: 27, cy: 120 },
    axles: [100, 300],
  },
  // Short overhangs; the roof drops into a steep hatch right behind the rear door
  HATCHBACK: {
    body: 'M66 120 C66 110 67 102 70 98 L114 60 C119 56 124 55 132 55 L194 54 C218 55 240 67 264 85 L328 92 C340 94 346 101 346 111 L346 122 C346 125 344 127 340 127 L318 127 A28 28 0 0 0 262 127 L138 127 A28 28 0 0 0 82 127 L70 127 C67 127 66 124 66 120 Z',
    glass: 'M88 86 L118 61 C122 59 127 59 132 59 L192 60 C210 61 230 72 250 86 Z',
    light: [332, 98, 344, 101],
    wheel: { r: 22, cy: 125 },
    axles: [110, 290],
  },
  // Estate: long and low, the roof runs flat all the way to the rear
  UNIVERSAL: {
    body: 'M26 122 C26 100 28 72 46 62 C54 58 62 57 74 57 L232 57 C252 58 270 70 292 88 L360 94 C372 96 380 104 380 114 L380 122 C380 125 378 127 374 127 L333 127 A28 28 0 0 0 277 127 L123 127 A28 28 0 0 0 67 127 L32 127 C28 127 26 125 26 122 Z',
    glass: 'M42 88 C44 74 52 64 76 64 L228 64 C246 65 262 74 278 88 Z',
    light: [364, 99, 378, 102],
    wheel: { r: 22, cy: 125 },
    axles: [95, 305],
  },
};

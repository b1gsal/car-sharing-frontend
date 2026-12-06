import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { CarResponseDto } from '../../core/models';
import { resolveImageUrl } from './car-image';
import { SILHOUETTES } from './car-silhouettes';

let nextId = 0;

export type CarVisualCar = Pick<CarResponseDto, 'brand' | 'model' | 'type'> & { imageUrl?: string | null };

/**
 * The car "plate": the car's uploaded image (or a local preview), or a side profile of its body
 * type when there is no image. Both stand on the same studio floor (a floor light and a contact
 * shadow at one baseline), inside the same box, so photos and profiles read at the same size and
 * height in a grid. Fills its container;
 * give the host an aspect ratio.
 */
@Component({
  selector: 'ui-car-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block overflow-hidden bg-carbon' },
  template: `
    <div
      class="absolute inset-0"
      [style.background]="ground()"
      aria-hidden="true"
    ></div>
    <div class="absolute" [class]="box()">
      <!-- Contact shadow: the shared baseline every car stands on -->
      <div
        class="absolute inset-x-[10%] -bottom-[3%] h-[9%] rounded-[50%] bg-black/70 blur-[6px]"
        aria-hidden="true"
      ></div>
      @if (src(); as url) {
        <img
          [src]="url"
          [alt]="car().brand + ' ' + car().model"
          class="absolute inset-0 size-full origin-bottom object-contain object-bottom transition-transform duration-700 ease-drive group-hover:scale-[1.03] [filter:drop-shadow(0_18px_14px_rgb(0_0_0/0.5))_drop-shadow(0_4px_4px_rgb(0_0_0/0.35))]"
          [attr.loading]="eager() ? 'eager' : 'lazy'"
          decoding="async"
          (error)="failed.set(true)"
        />
      } @else {
        <svg
          viewBox="20 28 364 120"
          class="absolute inset-x-0 bottom-0 w-full origin-bottom overflow-visible transition-transform duration-700 ease-drive group-hover:scale-[1.03]"
          role="img"
          [attr.aria-label]="car().brand + ' ' + car().model"
        >
          <defs>
            <linearGradient [attr.id]="gid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#58606b" />
              <stop offset="0.45" stop-color="#383e46" />
              <stop offset="1" stop-color="#23282e" />
            </linearGradient>
          </defs>
          <path [attr.d]="shape().body" [attr.fill]="'url(#' + gid + ')'" stroke="rgb(236 234 230 / 0.35)" stroke-width="1" />
          <path [attr.d]="shape().glass" fill="#0d0f12" stroke="rgb(236 234 230 / 0.16)" stroke-width="0.8" />
          <line
            [attr.x1]="shape().light[0]" [attr.y1]="shape().light[1]"
            [attr.x2]="shape().light[2]" [attr.y2]="shape().light[3]"
            stroke="var(--color-signal)" stroke-width="2.5" stroke-linecap="round"
          />
          @for (cx of shape().axles; track $index) {
            <circle [attr.cx]="cx" [attr.cy]="shape().wheel.cy" [attr.r]="shape().wheel.r" fill="#0a0c0e" stroke="#4a515b" stroke-width="1.5" />
            <circle [attr.cx]="cx" [attr.cy]="shape().wheel.cy" [attr.r]="shape().wheel.r * 0.4" fill="#353b43" />
          }
        </svg>
      }
    </div>
  `,
})
export class CarVisual {
  readonly car = input.required<CarVisualCar>();
  /** A local preview (object URL) that takes precedence over the car's stored image. */
  readonly previewSrc = input<string | null>(null);
  readonly eager = input(false);
  /** 'hero' keeps the car proportionate inside wide plates. */
  readonly framing = input<'card' | 'hero'>('card');

  protected readonly failed = signal(false);
  protected readonly gid = `car-body-${nextId++}`;
  protected readonly shape = computed(() => SILHOUETTES[this.car().type]);
  protected readonly src = computed(() =>
    this.failed() ? null : (this.previewSrc() ?? resolveImageUrl(this.car().imageUrl)),
  );
  /** One box per framing, so every car, photo or profile, lands at the same size and baseline. */
  protected readonly box = computed(() =>
    this.framing() === 'hero'
      ? 'inset-x-[8%] top-[8%] bottom-[10%] sm:inset-x-[20%] xl:inset-x-[22%] xl:top-[5%] xl:bottom-[9%]'
      : 'inset-x-[7%] top-[12%] bottom-[12%]',
  );
  /** The floor's baseline as a share of the plate's height, matching the box's bottom edge. */
  private readonly floor = computed(() => (this.framing() === 'hero' ? 90 : 88));
  /** Studio light from above, a pool of light on the floor, and the floor falling off to dark. */
  protected readonly ground = computed(() => {
    const y = this.floor();
    return [
      'radial-gradient(110% 75% at 50% 0%, rgb(236 234 230 / 0.09), transparent 62%)',
      `radial-gradient(48% 14% at 50% ${y}%, rgb(236 234 230 / 0.07), transparent 100%)`,
      `linear-gradient(to bottom, transparent ${y - 30}%, rgb(0 0 0 / 0.28) ${y - 14}%, rgb(0 0 0 / 0.1) 100%)`,
    ].join(', ');
  });

  constructor() {
    // A new image (or preview) gets a fresh chance to load.
    effect(() => {
      this.previewSrc();
      this.car().imageUrl;
      this.failed.set(false);
    });
  }
}


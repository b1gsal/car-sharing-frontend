import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { CarResponseDto } from '../../core/models';
import { resolveImageUrl } from './car-image';
import { SILHOUETTES } from './car-silhouettes';

let nextId = 0;

export type CarVisualCar = Pick<CarResponseDto, 'brand' | 'model' | 'type'> & { imageUrl?: string | null };

/**
 * The car "plate": the car's uploaded image (or a local preview) on a studio gradient with a soft
 * shadow, or a side profile of its body type when there is no image. Every image sits in the same
 * box with object-fit: contain, so cars read at the same size whatever the photo's proportions.
 * Fills its container; give the host an aspect ratio.
 */
@Component({
  selector: 'ui-car-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block overflow-hidden bg-carbon' },
  template: `
    <div
      class="absolute inset-0"
      style="background:
        radial-gradient(110% 75% at 50% 0%, rgb(236 234 230 / 0.1), transparent 62%),
        linear-gradient(to bottom, transparent 58%, rgb(0 0 0 / 0.32) 72%, rgb(0 0 0 / 0.12) 100%)"
      aria-hidden="true"
    ></div>
    @if (src(); as url) {
      <img
        [src]="url"
        [alt]="car().brand + ' ' + car().model"
        class="absolute object-contain object-bottom transition-transform duration-700 ease-drive group-hover:scale-[1.03] [filter:drop-shadow(0_22px_18px_rgb(0_0_0/0.55))_drop-shadow(0_6px_6px_rgb(0_0_0/0.35))]"
        [class]="box()"
        [attr.loading]="eager() ? 'eager' : 'lazy'"
        decoding="async"
        (error)="failed.set(true)"
      />
    } @else {
      <svg
        viewBox="0 0 400 160"
        class="absolute transition-transform duration-700 ease-drive group-hover:-translate-x-1.5"
        [class]="framing() === 'hero' ? 'inset-x-[12%] bottom-[12%] w-[76%] sm:inset-x-[24%] sm:bottom-[13%] sm:w-[52%]' : 'inset-x-[8%] bottom-[16%] w-[84%]'"
        role="img"
        [attr.aria-label]="car().brand + ' ' + car().model"
      >
        <defs>
          <linearGradient [attr.id]="gid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#424852" />
            <stop offset="0.45" stop-color="#2a2f36" />
            <stop offset="1" stop-color="#1b1f24" />
          </linearGradient>
        </defs>
        <ellipse cx="200" cy="128" rx="178" ry="7" fill="black" opacity="0.6" />
        <path [attr.d]="shape().body" [attr.fill]="'url(#' + gid + ')'" stroke="rgb(236 234 230 / 0.24)" stroke-width="1" />
        <path [attr.d]="shape().glass" fill="#0d0f12" stroke="rgb(236 234 230 / 0.12)" stroke-width="0.8" />
        <line
          [attr.x1]="shape().light[0]" [attr.y1]="shape().light[1]"
          [attr.x2]="shape().light[2]" [attr.y2]="shape().light[3]"
          stroke="var(--color-signal)" stroke-width="2.5" stroke-linecap="round"
        />
        @for (cx of wheels; track cx) {
          <circle [attr.cx]="cx" cy="124" r="23" fill="#0a0c0e" stroke="#3a4048" stroke-width="1.5" />
          <circle [attr.cx]="cx" cy="124" r="9" fill="#2c3138" />
        }
      </svg>
    }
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
  protected readonly wheels = [95, 305];
  protected readonly gid = `car-body-${nextId++}`;
  protected readonly shape = computed(() => SILHOUETTES[this.car().type]);
  protected readonly src = computed(() =>
    this.failed() ? null : (this.previewSrc() ?? resolveImageUrl(this.car().imageUrl)),
  );
  /** One box per framing, so every car photo lands at the same visual size. */
  protected readonly box = computed(() =>
    this.framing() === 'hero'
      ? 'inset-x-[8%] top-[8%] bottom-[9%] w-[84%] h-[83%] sm:inset-x-[20%] sm:w-[60%]'
      : 'inset-x-[7%] top-[12%] bottom-[11%] w-[86%] h-[77%]',
  );

  constructor() {
    // A new image (or preview) gets a fresh chance to load.
    effect(() => {
      this.previewSrc();
      this.car().imageUrl;
      this.failed.set(false);
    });
  }
}


import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { CarResponseDto } from '../../core/models';
import { carPhoto } from './car-photos';
import { SILHOUETTES } from './car-silhouettes';

let nextId = 0;

/**
 * The car "plate": a mapped photo when one exists, otherwise a studio-lit side profile
 * of the car's type. Fills its container; give the host an aspect ratio.
 */
@Component({
  selector: 'ui-car-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block overflow-hidden bg-carbon' },
  template: `
    @if (photo(); as src) {
      <img
        [src]="src"
        [alt]="car().brand + ' ' + car().model"
        class="absolute inset-0 size-full object-cover transition-transform duration-700 ease-drive group-hover:scale-[1.03]"
        [attr.loading]="eager() ? 'eager' : 'lazy'"
        decoding="async"
        (error)="failed.set(true)"
      />
    } @else {
      <div
        class="absolute inset-0"
        style="background:
          radial-gradient(110% 75% at 50% 0%, rgb(236 234 230 / 0.1), transparent 62%),
          linear-gradient(to bottom, transparent 58%, rgb(0 0 0 / 0.32) 72%, rgb(0 0 0 / 0.12) 100%)"
        aria-hidden="true"
      ></div>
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
  protected readonly gid = `car-body-${nextId++}`;
  readonly car = input.required<Pick<CarResponseDto, 'brand' | 'model' | 'type'>>();
  readonly eager = input(false);
  /** 'hero' keeps the silhouette proportionate inside wide plates. */
  readonly framing = input<'card' | 'hero'>('card');

  protected readonly failed = signal(false);
  protected readonly wheels = [95, 305];
  protected readonly photo = computed(() => (this.failed() ? null : carPhoto(this.car())));
  protected readonly shape = computed(() => SILHOUETTES[this.car().type]);
}

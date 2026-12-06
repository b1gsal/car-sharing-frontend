import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'signal' | 'go' | 'stop';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-white/[0.06] text-chalk/80',
  signal: 'bg-signal/12 text-signal',
  go: 'bg-go/12 text-go',
  stop: 'bg-stop/12 text-stop',
};

@Component({
  selector: 'ui-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span><ng-content />`,
})
export class Badge {
  readonly tone = input<BadgeTone>('neutral');
  protected readonly classes = computed(
    () =>
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none ' +
      TONES[this.tone()],
  );
}

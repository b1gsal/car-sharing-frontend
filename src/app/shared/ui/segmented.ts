import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface SegmentOption<T> {
  value: T;
  label: string;
}

/**
 * Small exclusive switch for views like Active / Past. It reads as a filter: the chosen option is a
 * raised fill, with no amber underline, so it doesn't compete with the tab bar above it.
 */
@Component({
  selector: 'ui-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex rounded-control border border-line bg-carbon p-1', role: 'group' },
  template: `
    @for (opt of options(); track opt.value) {
      <button
        type="button"
        class="h-10 rounded-[3px] px-4 text-sm font-semibold transition-colors duration-200 ease-drive"
        [class]="opt.value === value() ? 'bg-steel text-chalk' : 'text-fog hover:text-chalk'"
        [attr.aria-pressed]="opt.value === value()"
        (click)="value.set(opt.value)"
      >
        {{ opt.label }}
      </button>
    }
  `,
})
export class Segmented<T> {
  readonly options = input.required<SegmentOption<T>[]>();
  readonly value = model.required<T>();
}

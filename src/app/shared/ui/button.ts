import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'relative inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap select-none ' +
  'transition-[background-color,border-color,color,transform] duration-200 ease-drive ' +
  // Steps up on hover, presses back down on click; still under reduced motion
  'hover:-translate-y-px active:translate-y-0 motion-reduce:hover:translate-y-0 ' +
  'disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-signal text-signal-ink hover:bg-signal-bright disabled:bg-steel disabled:text-chalk/45 disabled:opacity-100',
  secondary: 'border border-line-strong text-chalk hover:border-chalk/50 hover:bg-white/[0.03]',
  ghost: 'text-chalk/85 hover:text-chalk hover:bg-white/[0.05]',
  danger: 'border border-stop/45 text-stop hover:bg-stop/10',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-[0.95rem]',
  lg: 'h-14 px-7 text-base',
};

/** Usage: <button uiButton variant="primary">Reserve</button> or <a uiButton routerLink="…">. */
@Component({
  selector: 'button[uiButton], a[uiButton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.aria-busy]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span
        class="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"
        aria-hidden="true"
      ></span>
    }
    <ng-content />
  `,
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    [
      BASE,
      VARIANTS[this.variant()],
      SIZES[this.size()],
      this.block() ? 'w-full' : '',
      this.loading() ? 'pointer-events-none' : '',
    ].join(' '),
  );
}

import { ChangeDetectionStrategy, Component, ElementRef, effect, inject } from '@angular/core';
import { ToastService } from './toast.service';

@Component({
  selector: 'ui-toast-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // A manual popover lives in the browser's top layer, so toasts stay visible above modal dialogs.
    popover: 'manual',
    class:
      'pointer-events-none fixed top-auto right-4 bottom-4 left-4 m-0 flex-col items-stretch gap-2 overflow-visible border-0 bg-transparent p-0 ' +
      '[&:popover-open]:flex sm:right-6 sm:bottom-6 sm:left-auto sm:w-96',
    'aria-live': 'polite',
    role: 'status',
  },
  template: `
    @for (t of toasts.toasts(); track t.id) {
      <div
        class="pointer-events-auto flex animate-rise items-start gap-3 rounded-control border border-line-strong bg-gunmetal/95 px-4 py-3.5 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.7)] backdrop-blur"
      >
        <span
          class="mt-2 size-2 shrink-0 rounded-full"
          [class.bg-go]="t.tone === 'success'"
          [class.bg-stop]="t.tone === 'error'"
          [class.bg-signal]="t.tone === 'info'"
          aria-hidden="true"
        ></span>
        <p class="flex-1 text-sm text-chalk">{{ t.message }}</p>
        <button
          type="button"
          class="-mr-1 grid size-7 place-items-center rounded-control text-fog transition-colors hover:text-chalk"
          (click)="toasts.dismiss(t.id)"
          aria-label="Dismiss"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M1 1l10 10M11 1L1 11" />
          </svg>
        </button>
      </div>
    }
  `,
})
export class ToastOutlet {
  protected readonly toasts = inject(ToastService);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => {
      const count = this.toasts.toasts().length;
      if (!this.el.showPopover) return;
      // Re-open on every change so the outlet is re-stacked above any dialog opened since.
      if (this.el.matches(':popover-open')) this.el.hidePopover();
      if (count > 0) this.el.showPopover();
    });
  }
}

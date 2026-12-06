import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  model,
  viewChild,
} from '@angular/core';

/**
 * Native <dialog> (focus trap, Esc, inert background for free).
 * <ui-dialog [(open)]="confirmOpen" title="Delete car?"> body … <div dialog-actions>…</div></ui-dialog>
 */
@Component({
  selector: 'ui-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dlg
      class="m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-media border border-line-strong bg-carbon p-0 text-chalk shadow-[0_40px_80px_-20px_rgb(0_0_0/0.8)] backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-rise"
      [attr.aria-labelledby]="'dlg-title'"
      (close)="open.set(false)"
      (click)="onBackdrop($event)"
    >
      <div class="p-6 sm:p-8">
        <h2 id="dlg-title" class="text-title">{{ title() }}</h2>
        <div class="mt-3 text-fog"><ng-content /></div>
        <div class="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <ng-content select="[dialog-actions]" />
        </div>
      </div>
    </dialog>
  `,
})
export class Dialog {
  readonly title = input.required<string>();
  readonly open = model(false);
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      if (this.open() && !el.open) el.showModal();
      if (!this.open() && el.open) el.close();
    });
  }

  protected onBackdrop(e: MouseEvent) {
    if (e.target === this.dlg().nativeElement) this.open.set(false);
  }
}

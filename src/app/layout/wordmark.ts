import { ChangeDetectionStrategy, Component } from '@angular/core';

/** "Kerb" wordmark with an amber indicator bar. */
@Component({
  selector: 'app-wordmark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-2.5' },
  template: `
    <span class="h-3.5 w-1.5 rounded-[1px] bg-signal" aria-hidden="true"></span>
    <span class="font-display text-lg font-semibold tracking-[-0.03em]">Kerb</span>
  `,
})
export class Wordmark {}

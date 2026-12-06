import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CurrentUserStore } from '../../core/auth/current-user.store';
import { Skeleton } from '../../shared/ui';

@Component({
  selector: 'app-account-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-max page-x pt-12 pb-24 md:pt-20 md:pb-32">
      <header>
        <p class="text-lg text-fog">
          @if (users.user(); as u) {
            {{ u.firstName }} {{ u.lastName }}
          } @else if (users.resource.isLoading()) {
            <ui-skeleton class="inline-block h-5 w-40 align-middle" />
          } @else {
            Your account
          }
        </p>
        <h1 class="mt-2 text-headline">My account</h1>
      </header>

      <nav class="mt-10 -mx-5 overflow-x-auto border-b border-line px-5 lg:mx-0 lg:px-0" aria-label="Account">
        <div class="flex w-max gap-8">
          @for (tab of tabs; track tab.link) {
            <a
              [routerLink]="tab.link"
              routerLinkActive="!text-chalk after:!bg-signal"
              ariaCurrentWhenActive="page"
              class="relative pb-4 text-sm font-semibold text-fog transition-colors hover:text-chalk after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-transparent"
              >{{ tab.label }}</a
            >
          }
        </div>
      </nav>

      <div class="mt-10"><router-outlet /></div>
    </div>
  `,
})
export class AccountLayout {
  protected readonly users = inject(CurrentUserStore);
  protected readonly tabs = [
    { label: 'Rentals', link: '/account/rentals' },
    { label: 'Payments', link: '/account/payments' },
    { label: 'Profile', link: '/account/profile' },
  ];
}

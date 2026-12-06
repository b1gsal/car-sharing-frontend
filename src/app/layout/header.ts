import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthStore } from '../core/auth/auth.store';
import { Button } from '../shared/ui/button';
import { ToastService } from '../shared/ui/toast.service';
import { Wordmark } from './wordmark';

interface NavItem {
  label: string;
  link: string;
  fragment?: string;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Button, Wordmark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sticky top-0 z-40 block border-b border-line bg-asphalt/80 backdrop-blur-md' },
  template: `
    <div class="page-max page-x flex h-16 items-center justify-between gap-6 md:h-20">
      <a routerLink="/" aria-label="Kerb home" class="rounded-control"><app-wordmark /></a>

      <nav class="hidden items-center gap-1 md:flex" aria-label="Main">
        @for (item of primary; track item.label) {
          <a
            [routerLink]="item.link"
            [fragment]="item.fragment"
            [routerLinkActive]="item.fragment ? [] : ['!text-chalk']"
            class="rounded-control px-3 py-2 text-sm font-medium text-fog transition-colors hover:text-chalk"
            >{{ item.label }}</a
          >
        }
        @if (auth.isManager()) {
          <a
            routerLink="/manager"
            routerLinkActive="!text-chalk"
            class="rounded-control px-3 py-2 text-sm font-medium text-fog transition-colors hover:text-chalk"
            >Manage</a
          >
        }
      </nav>

      <div class="hidden items-center gap-2 md:flex">
        @if (auth.isAuthenticated()) {
          <a uiButton variant="ghost" size="sm" routerLink="/account">My account</a>
          <button uiButton variant="secondary" size="sm" type="button" (click)="signOut()">Sign out</button>
        } @else {
          <a uiButton variant="ghost" size="sm" routerLink="/login">Sign in</a>
          <a uiButton size="sm" routerLink="/register">Create account</a>
        }
      </div>

      <button
        type="button"
        class="-mr-2 grid size-11 place-items-center rounded-control text-chalk md:hidden"
        [attr.aria-expanded]="menuOpen()"
        aria-controls="mobile-menu"
        [attr.aria-label]="menuOpen() ? 'Close menu' : 'Open menu'"
        (click)="menuOpen.set(!menuOpen())"
      >
        <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          @if (menuOpen()) {
            <path d="M3 1l14 12M17 1L3 13" />
          } @else {
            <path d="M0 1h20M0 7h20M6 13h14" />
          }
        </svg>
      </button>
    </div>

    @if (menuOpen()) {
      <nav id="mobile-menu" class="animate-fade border-t border-line md:hidden" aria-label="Mobile">
        <div class="page-x flex flex-col py-4">
          @for (item of primary; track item.label) {
            <a [routerLink]="item.link" [fragment]="item.fragment" class="py-3 font-display text-2xl">{{ item.label }}</a>
          }
          @if (auth.isManager()) {
            <a routerLink="/manager" class="py-3 font-display text-2xl">Manage</a>
          }
          <div class="mt-6 flex flex-col gap-3 border-t border-line pt-6">
            @if (auth.isAuthenticated()) {
              <a uiButton variant="secondary" block routerLink="/account">My account</a>
              <button uiButton variant="ghost" block type="button" (click)="signOut()">Sign out</button>
            } @else {
              <a uiButton block routerLink="/register">Create account</a>
              <a uiButton variant="secondary" block routerLink="/login">Sign in</a>
            }
          </div>
        </div>
      </nav>
    }
  `,
})
export class Header {
  protected readonly auth = inject(AuthStore);
  protected readonly menuOpen = signal(false);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly primary: NavItem[] = [
    { label: 'Fleet', link: '/cars' },
    { label: 'How it works', link: '/', fragment: 'how-it-works' },
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }

  /** Guards don't re-run on sign-out, so leave protected areas explicitly. */
  protected signOut() {
    this.auth.logout();
    this.menuOpen.set(false);
    if (/^\/(account|manager)(\/|$|\?)/.test(this.router.url)) this.router.navigateByUrl('/');
    this.toast.info('Signed out.');
  }
}

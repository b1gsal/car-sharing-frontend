import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthApiService } from '../api/auth-api.service';
import { RoleName, UserLoginRequestDto } from '../models';
import { JwtClaims, decodeJwt } from './jwt';

const STORAGE_KEY = 'cs.token';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApiService);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.readValidToken());
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;

  readonly token = this._token.asReadonly();
  readonly claims = computed<JwtClaims | null>(() => {
    const t = this._token();
    return t ? decodeJwt(t) : null;
  });
  readonly isAuthenticated = computed(() => this.claims() !== null);
  readonly email = computed(() => this.claims()?.sub ?? null);
  readonly roles = computed<RoleName[]>(() => this.claims()?.roles ?? []);
  readonly isManager = computed(() => this.roles().includes('ROLE_MANAGER'));

  constructor() {
    effect(() => {
      const t = this._token();
      if (t) localStorage.setItem(STORAGE_KEY, t);
      else localStorage.removeItem(STORAGE_KEY);
      this.scheduleExpiry();
    });
  }

  login(dto: UserLoginRequestDto): Observable<unknown> {
    return this.api.login(dto).pipe(tap(({ token }) => this._token.set(token)));
  }

  hasRole(role: RoleName): boolean {
    return this.roles().includes(role);
  }

  /** Clears the session. With `redirect`, sends the user to /login keeping where they were. */
  logout(opts: { redirect?: boolean; expired?: boolean } = {}): void {
    this._token.set(null);
    if (opts.redirect) {
      const returnUrl = this.router.url.startsWith('/login') ? undefined : this.router.url;
      this.router.navigate(['/login'], {
        queryParams: { returnUrl, reason: opts.expired ? 'expired' : undefined },
      });
    }
  }

  private scheduleExpiry(): void {
    clearTimeout(this.expiryTimer);
    const exp = this.claims()?.exp;
    if (!exp) return;
    const ms = exp * 1000 - Date.now();
    if (ms <= 0) {
      queueMicrotask(() => this.logout({ redirect: true, expired: true }));
      return;
    }
    this.expiryTimer = setTimeout(() => this.logout({ redirect: true, expired: true }), ms);
  }

  private readValidToken(): string | null {
    const t = localStorage.getItem(STORAGE_KEY);
    if (!t) return null;
    const c = decodeJwt(t);
    return c && c.exp * 1000 > Date.now() ? t : null;
  }
}

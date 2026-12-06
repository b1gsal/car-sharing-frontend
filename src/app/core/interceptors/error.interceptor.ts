import { HttpClient, HttpContext, HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';
import { ApiError } from '../models';

/** Marks the session probe so it never triggers another probe. */
const SESSION_PROBE = new HttpContextToken<boolean>(() => false);

/**
 * Normalizes the backend's mixed error bodies into ApiError:
 *  - 400 validation  → { field: message } JSON
 *  - business errors → plain-text body
 *  - 401/403         → Spring default JSON / empty body
 *
 * Session handling: the backend has no authentication entry point, so a missing, expired or forged
 * token comes back as 403 — the same status as "signed in but not allowed". When a request that
 * carried a token gets 401/403, GET /users/me (open to every signed-in user) tells the two apart.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const injector = inject(Injector);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || !req.url.startsWith(environment.apiUrl)) {
        return throwError(() => err);
      }
      const apiError = normalize(err);
      const hadToken = req.headers.has('Authorization');
      const isProbe = req.context.get(SESSION_PROBE);

      if (!hadToken || isProbe || (err.status !== 401 && err.status !== 403)) {
        return throwError(() => apiError);
      }

      const isMeRequest = req.method === 'GET' && req.url === `${environment.apiUrl}/users/me`;
      const sessionValid$: Observable<boolean> =
        err.status === 401 || isMeRequest
          ? of(false)
          : injector
              .get(HttpClient)
              .get(`${environment.apiUrl}/users/me`, { context: new HttpContext().set(SESSION_PROBE, true) })
              .pipe(
                map(() => true),
                // The probe passes through this interceptor too, so it fails with a normalized ApiError.
                catchError((probeErr: { status?: number }) =>
                  of(probeErr?.status !== 401 && probeErr?.status !== 403),
                ),
              );

      return sessionValid$.pipe(
        switchMap((valid) => {
          if (!valid) {
            auth.logout({ redirect: true, expired: true });
            return throwError(() => ({ ...apiError, message: fallbackMessage(401) }) satisfies ApiError);
          }
          return throwError(() => apiError);
        }),
      );
    }),
  );
};

function normalize(err: HttpErrorResponse): ApiError {
  const body = err.error;
  const fieldErrors: Record<string, string> = {};
  let message = '';

  if (typeof body === 'string') {
    message = body.trim();
  } else if (body && typeof body === 'object' && !(body instanceof ProgressEvent)) {
    const looksLikeSpringDefault = 'timestamp' in body && 'status' in body;
    if (looksLikeSpringDefault) {
      message = typeof body.message === 'string' ? body.message : '';
    } else {
      for (const [k, v] of Object.entries(body)) {
        if (typeof v === 'string') fieldErrors[k] = v;
      }
      message = Object.values(fieldErrors)[0] ?? '';
    }
  }

  if (!message) message = fallbackMessage(err.status);
  return { status: err.status, message, fieldErrors };
}

function fallbackMessage(status: number): string {
  switch (status) {
    case 0:
      return 'The server is unreachable. Check your connection and try again.';
    case 401:
      return 'Your session has ended. Sign in again to continue.';
    case 403:
      return 'Your account doesn’t have access to this action.';
    case 404:
      return 'This item no longer exists.';
    default:
      return status >= 500
        ? 'The server ran into a problem. Try again in a moment.'
        : 'The request couldn’t be completed.';
  }
}

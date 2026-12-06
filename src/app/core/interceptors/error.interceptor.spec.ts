import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';
import { ApiError } from '../models';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';

const API = environment.apiUrl;

describe('errorInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let logout: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    logout = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: { token: () => 'tkn', logout } },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  const capture = (obs: ReturnType<HttpClient['get']>) => {
    let error: ApiError | undefined;
    obs.subscribe({ error: (e) => (error = e) });
    return () => error;
  };

  it('normalizes plain-text business errors', () => {
    const err = capture(http.post(`${API}/rentals`, {}));
    ctrl.expectOne(`${API}/rentals`).flush('You already have an active rental', { status: 400, statusText: 'Bad Request' });
    expect(err()).toEqual({ status: 400, message: 'You already have an active rental', fieldErrors: {} });
  });

  it('collects validation maps as field errors', () => {
    const err = capture(http.post(`${API}/auth/registration`, {}));
    ctrl.expectOne(`${API}/auth/registration`).flush({ email: 'must not be blank' }, { status: 400, statusText: 'Bad Request' });
    expect(err()?.fieldErrors).toEqual({ email: 'must not be blank' });
  });

  it('ends the session when /users/me itself is rejected', () => {
    capture(http.get(`${API}/users/me`));
    ctrl.expectOne(`${API}/users/me`).flush({ timestamp: 'x', status: 403 }, { status: 403, statusText: 'Forbidden' });
    expect(logout).toHaveBeenCalledWith({ redirect: true, expired: true });
  });

  it('keeps the session for a real permission error (probe succeeds)', () => {
    const err = capture(http.post(`${API}/cars`, {}));
    ctrl.expectOne(`${API}/cars`).flush(null, { status: 403, statusText: 'Forbidden' });
    ctrl.expectOne(`${API}/users/me`).flush({ id: 1 });
    expect(logout).not.toHaveBeenCalled();
    expect(err()?.status).toBe(403);
  });

  it('ends the session when the probe is rejected too', () => {
    capture(http.post(`${API}/cars`, {}));
    ctrl.expectOne(`${API}/cars`).flush(null, { status: 403, statusText: 'Forbidden' });
    ctrl.expectOne(`${API}/users/me`).flush(null, { status: 403, statusText: 'Forbidden' });
    expect(logout).toHaveBeenCalledTimes(1);
  });
});

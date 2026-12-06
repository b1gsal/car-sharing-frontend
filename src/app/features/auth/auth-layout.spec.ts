import { TestBed } from '@angular/core/testing';
import { NEVER, Subject, of, throwError } from 'rxjs';
import { CarApiService } from '../../core/api/car-api.service';
import { CarResponseDto, Page } from '../../core/models';
import { AuthLayout, pickFeatured } from './auth-layout';

const car = (over: Partial<CarResponseDto>): CarResponseDto => ({
  id: 1, brand: 'Skoda', model: 'Superb', type: 'UNIVERSAL', dailyFee: 39, inventory: 2, imageUrl: '/images/a.png', ...over,
});
const page = (content: CarResponseDto[]) => ({ content }) as Page<CarResponseDto>;

describe('pickFeatured', () => {
  it('takes the priciest bookable car with a photo', () => {
    const cars = [
      car({ id: 1, dailyFee: 39 }),
      car({ id: 2, dailyFee: 300, imageUrl: null }),
      car({ id: 3, dailyFee: 250, inventory: 0 }),
      car({ id: 4, dailyFee: 115 }),
    ];
    expect(pickFeatured(cars)?.id).toBe(4);
  });

  it('returns null when no bookable car has a photo', () => {
    expect(pickFeatured([car({ imageUrl: null }), car({ inventory: 0 })])).toBeNull();
  });
});

describe('AuthLayout plate', () => {
  function render(list: unknown) {
    TestBed.configureTestingModule({
      imports: [AuthLayout],
      providers: [{ provide: CarApiService, useValue: { list: () => list } }],
    });
    const fixture = TestBed.createComponent(AuthLayout);
    fixture.componentRef.setInput('title', 'Sign in');
    fixture.detectChanges();
    return fixture;
  }
  const text = (f: { nativeElement: HTMLElement }) => f.nativeElement.textContent ?? '';
  const hasPhoto = (f: { nativeElement: HTMLElement }) => !!f.nativeElement.querySelector('ui-car-visual img');
  const hasProfile = (f: { nativeElement: HTMLElement }) => !!f.nativeElement.querySelector('ui-car-visual svg');

  it('shows the profile at once while the fleet is loading', () => {
    const f = render(NEVER);
    expect(hasProfile(f)).toBe(true);
    expect(hasPhoto(f)).toBe(false);
  });

  it('swaps to the featured photo when the fleet loads', async () => {
    const f = render(of(page([car({ brand: 'Porsche', model: 'Taycan', dailyFee: 289 })])));
    await f.whenStable();
    expect(hasPhoto(f)).toBe(true);
    expect(text(f)).toContain('Porsche Taycan');
  });

  it('keeps the profile, with no error, when the request fails', async () => {
    const f = render(throwError(() => ({ status: 0, message: 'offline' })));
    await f.whenStable();
    expect(hasProfile(f)).toBe(true);
    expect(text(f)).not.toMatch(/offline|error|couldn/i);
  });

  it('keeps the profile when the request is too slow', async () => {
    vi.useFakeTimers();
    const slow = new Subject<Page<CarResponseDto>>();
    const f = render(slow);
    vi.advanceTimersByTime(2600);
    slow.next(page([car({})]));
    f.detectChanges();
    expect(hasPhoto(f)).toBe(false);
    expect(hasProfile(f)).toBe(true);
    vi.useRealTimers();
  });
});

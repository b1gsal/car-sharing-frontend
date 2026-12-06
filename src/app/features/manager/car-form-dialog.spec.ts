import { HttpEventType, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { CarApiService } from '../../core/api/car-api.service';
import { CarResponseDto } from '../../core/models';
import { CarFormDialog } from './car-form-dialog';

const car: CarResponseDto = {
  id: 10, brand: 'Porsche', model: 'Taycan', type: 'SEDAN', dailyFee: 289, inventory: 1, imageUrl: null,
};

describe('CarFormDialog image upload', () => {
  let upload$: Subject<any>;
  let api: { update: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn>; uploadImage: ReturnType<typeof vi.fn>; deleteImage: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    upload$ = new Subject();
    api = { update: vi.fn(), create: vi.fn(), uploadImage: vi.fn(() => upload$), deleteImage: vi.fn(() => of(car)) };
    // jsdom has no object URLs
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
    TestBed.configureTestingModule({ imports: [CarFormDialog], providers: [{ provide: CarApiService, useValue: api }] });
  });

  async function openWithStagedFile() {
    const fixture = TestBed.createComponent(CarFormDialog);
    fixture.componentRef.setInput('car', car);
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#car-image-input');
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'car.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    return { fixture, file };
  }

  it('uploads the staged file on save and shows progress', async () => {
    const { fixture, file } = await openWithStagedFile();
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);

    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(api.update).not.toHaveBeenCalled(); // nothing but the image changed
    expect(api.uploadImage).toHaveBeenCalledWith(10, file);

    upload$.next({ type: HttpEventType.UploadProgress, loaded: 30, total: 120 });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('25%');

    upload$.next({ type: HttpEventType.UploadProgress, loaded: 90, total: 120 });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('75%');

    const updated = { ...car, imageUrl: '/images/abc.png' };
    upload$.next(new HttpResponse({ body: updated }));
    upload$.complete();
    await fixture.whenStable();
    expect(saved).toHaveBeenCalledWith(updated);
  });

  it('keeps the dialog open and shows the server message when the upload is rejected', async () => {
    const { fixture } = await openWithStagedFile();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    upload$.error({ status: 415, message: 'Only JPEG, PNG and WebP images are supported.', fieldErrors: {} });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('#car-image-error').textContent).toContain(
      'Only JPEG, PNG and WebP images are supported.',
    );
  });

  it('rejects files over 5 MB before uploading', async () => {
    const fixture = TestBed.createComponent(CarFormDialog);
    fixture.componentRef.setInput('car', car);
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#car-image-input');
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [big] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('#car-image-error').textContent).toContain('at most 5 MB');
    expect(api.uploadImage).not.toHaveBeenCalled();
  });
});

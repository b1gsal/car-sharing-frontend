import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CarRequestDto, CarResponseDto, CarUpdateDto, Page, PageRequest, toPage } from '../models';
import { buildParams, pageParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class CarApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/cars`;
  /** Rentals/payments only carry carId — cache lookups so lists don't refetch. */
  private readonly cache = new Map<number, Observable<CarResponseDto>>();

  list(p: PageRequest = {}): Observable<Page<CarResponseDto>> {
    return this.http
      .get<any>(this.base, { params: buildParams(pageParams(p)) })
      .pipe(map((raw) => toPage<CarResponseDto>(raw)));
  }

  get(id: number): Observable<CarResponseDto> {
    return this.http.get<CarResponseDto>(`${this.base}/${id}`);
  }

  /** Cached variant for list views (rentals, payments). Failed lookups are evicted. */
  getCached(id: number): Observable<CarResponseDto> {
    let obs = this.cache.get(id);
    if (!obs) {
      obs = this.get(id).pipe(
        tap({ error: () => this.cache.delete(id) }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.cache.set(id, obs);
    }
    return obs;
  }

  create(dto: CarRequestDto) {
    return this.http.post<CarResponseDto>(this.base, dto).pipe(tap(() => this.cache.clear()));
  }

  update(id: number, dto: CarUpdateDto) {
    return this.http
      .patch<CarResponseDto>(`${this.base}/${id}`, dto)
      .pipe(tap(() => this.cache.delete(id)));
  }

  /** Multipart upload; emits progress events, then the updated car. */
  uploadImage(id: number, file: File): Observable<HttpEvent<CarResponseDto>> {
    const body = new FormData();
    body.append('file', file);
    return this.http
      .post<CarResponseDto>(`${this.base}/${id}/image`, body, { reportProgress: true, observe: 'events' })
      .pipe(tap((e) => e.type === HttpEventType.Response && this.cache.delete(id)));
  }

  deleteImage(id: number) {
    return this.http.delete<CarResponseDto>(`${this.base}/${id}/image`).pipe(tap(() => this.cache.delete(id)));
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(tap(() => this.cache.delete(id)));
  }
}

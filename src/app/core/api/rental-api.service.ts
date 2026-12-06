import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PageRequest,
  RentalFilter,
  RentalRequestDto,
  RentalResponseDto,
  toPage,
} from '../models';
import { buildParams, pageParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class RentalApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/rentals`;

  create(dto: RentalRequestDto) {
    return this.http.post<RentalResponseDto>(this.base, dto);
  }

  /** Customers always get their own rentals; user_id is honoured for managers only. */
  list(filter: RentalFilter = {}, p: PageRequest = {}) {
    const params = buildParams({
      user_id: filter.userId,
      is_active: filter.isActive,
      ...pageParams(p),
    });
    return this.http
      .get<any>(this.base, { params })
      .pipe(map((raw) => toPage<RentalResponseDto>(raw)));
  }

  get(id: number) {
    return this.http.get<RentalResponseDto>(`${this.base}/${id}`);
  }

  returnCar(id: number) {
    return this.http.post<RentalResponseDto>(`${this.base}/${id}/return`, null);
  }
}

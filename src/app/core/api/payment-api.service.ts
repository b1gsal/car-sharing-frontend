import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageRequest, PaymentRequestDto, PaymentResponseDto, toPage } from '../models';
import { buildParams, pageParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class PaymentApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/payments`;

  /** Returns an existing PENDING session or renews an EXPIRED one when present. */
  create(dto: PaymentRequestDto) {
    return this.http.post<PaymentResponseDto>(this.base, dto);
  }

  list(userId: number | null = null, p: PageRequest = {}) {
    const params = buildParams({ user_id: userId, ...pageParams(p) });
    return this.http
      .get<any>(this.base, { params })
      .pipe(map((raw) => toPage<PaymentResponseDto>(raw)));
  }

  renew(id: number) {
    return this.http.post<PaymentResponseDto>(`${this.base}/${id}/renew`, null);
  }

  /** Public: confirms the Stripe session and marks the payment PAID. */
  confirmSuccess(sessionId: string) {
    return this.http.get<PaymentResponseDto>(`${this.base}/success`, {
      params: buildParams({ session_id: sessionId }),
    });
  }
}

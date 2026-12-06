import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  UserLoginRequestDto,
  UserLoginResponseDto,
  UserRegisterRequestDto,
  UserResponseDto,
} from '../models';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/auth`;

  register(dto: UserRegisterRequestDto) {
    return this.http.post<UserResponseDto>(`${this.base}/registration`, dto);
  }

  login(dto: UserLoginRequestDto) {
    return this.http.post<UserLoginResponseDto>(`${this.base}/login`, dto);
  }
}

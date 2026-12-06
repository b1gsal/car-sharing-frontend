import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { RoleNameDto, UserResponseDto, UserResponseWithRoleDto, UserUpdateDto } from '../models';

@Injectable({ providedIn: 'root' })
export class UserApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/users`;

  me() {
    return this.http.get<UserResponseDto>(`${this.base}/me`);
  }

  updateMe(dto: UserUpdateDto) {
    return this.http.patch<UserResponseDto>(`${this.base}/me`, dto);
  }

  /** Manager only */
  updateRole(userId: number, dto: RoleNameDto) {
    return this.http.put<UserResponseWithRoleDto>(`${this.base}/${userId}/role`, dto);
  }
}

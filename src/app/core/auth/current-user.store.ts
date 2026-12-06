import { Injectable, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { UserApiService } from '../api/user-api.service';
import { UserResponseDto } from '../models';
import { AuthStore } from './auth.store';

/** The signed-in user's profile, loaded once per token and shared across account pages. */
@Injectable({ providedIn: 'root' })
export class CurrentUserStore {
  private readonly auth = inject(AuthStore);
  private readonly api = inject(UserApiService);

  readonly resource = rxResource({
    params: () => this.auth.token() ?? undefined,
    stream: () => this.api.me(),
  });

  /** Safe accessor: resource.value() throws while in an error state. */
  readonly user = computed<UserResponseDto | null>(() => (this.resource.hasValue() ? this.resource.value() : null));

  set(user: UserResponseDto) {
    this.resource.set(user);
  }
}

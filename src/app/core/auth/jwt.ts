import { RoleName } from '../models';

export interface JwtClaims {
  /** email */
  sub: string;
  iat?: number;
  /** seconds since epoch */
  exp: number;
  /** Added by the backend change described in the plan; absent on older tokens. */
  roles?: RoleName[];
}

export function decodeJwt(token: string): JwtClaims | null {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(json, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as JwtClaims;
  } catch {
    return null;
  }
}

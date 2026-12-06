import { decodeJwt } from './jwt';

const b64url = (o: object) =>
  btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('decodeJwt', () => {
  it('reads subject, expiry and roles', () => {
    const token = `${b64url({ alg: 'HS384' })}.${b64url({ sub: 'a@b.c', exp: 10, roles: ['ROLE_MANAGER'] })}.sig`;
    expect(decodeJwt(token)).toEqual({ sub: 'a@b.c', exp: 10, roles: ['ROLE_MANAGER'] });
  });

  it('returns null for garbage', () => {
    expect(decodeJwt('not-a-token')).toBeNull();
  });
});

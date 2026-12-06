/** Mirrors model.RoleName */
export type RoleName = 'ROLE_MANAGER' | 'ROLE_CUSTOMER';
export const ROLE_NAMES: readonly RoleName[] = ['ROLE_CUSTOMER', 'ROLE_MANAGER'];

/** UserRegisterRequestDto */
export interface UserRegisterRequestDto {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  repeatPassword: string;
}

/** UserLoginRequestDto */
export interface UserLoginRequestDto {
  email: string;
  password: string;
}

/** UserLoginResponseDto */
export interface UserLoginResponseDto {
  token: string;
}

/** UserResponseDto */
export interface UserResponseDto {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
}

/** UserUpdateDto — every field optional; password requires matching repeatPassword */
export interface UserUpdateDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  repeatPassword?: string;
}

/** RoleNameDto */
export interface RoleNameDto {
  roleName: RoleName;
}

/** Role entity as serialized by Jackson (id, name, authority getter) */
export interface Role {
  id: number;
  name: RoleName;
  authority: string;
}

/** UserResponseWithRoleDto */
export interface UserResponseWithRoleDto {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  roles: Role[];
}

export const ROLE_USER = 'utilisateur';
export const ROLE_ADMIN = 'admin';

export interface AuthenticatedUser {
  sub: string;
  username?: string;
  roles: string[];
}

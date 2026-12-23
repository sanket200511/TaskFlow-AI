import type { SafeUser } from '../users/user.types.js';

export type TokenType = 'access' | 'refresh';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
  type: 'refresh';
}

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
}

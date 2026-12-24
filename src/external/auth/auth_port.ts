export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: AuthUser;
  session: AuthSession | null;
}

export interface AuthPort {
  signUp(email: string, password: string): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  refresh(refreshToken: string): Promise<AuthResult>;
  verifyAccessToken(accessToken: string): Promise<AuthUser>;
}

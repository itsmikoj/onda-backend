import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "../../../core/env";
import { AppError, BadRequestError, UnauthorizedError } from "../../../core/errors";
import type { AuthPort, AuthResult, AuthSession, AuthUser } from "../auth_port";

export class SupabaseAuthAdapter implements AuthPort {
  private readonly client: SupabaseClient;

  constructor(env: Env) {
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await this.client.auth.signUp({ email, password });
    if (error) {
      throw new AppError(400, "signup_failed", error.message);
    }
    if (!data.user) {
      throw new BadRequestError("Could not create user");
    }
    return { user: toAuthUser(data.user), session: toSession(data.session) };
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error || !data.user || !data.session) {
      throw new UnauthorizedError("Invalid email or password");
    }
    return { user: toAuthUser(data.user), session: toSession(data.session) };
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    const { data, error } = await this.client.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.user || !data.session) {
      throw new UnauthorizedError("Invalid or expired refresh token");
    }
    return { user: toAuthUser(data.user), session: toSession(data.session) };
  }

  async verifyAccessToken(accessToken: string): Promise<AuthUser> {
    const { data, error } = await this.client.auth.getUser(accessToken);
    if (error || !data.user) {
      throw new UnauthorizedError("Invalid or expired access token");
    }
    return toAuthUser(data.user);
  }
}

function toAuthUser(user: { id: string; email?: string }): AuthUser {
  return { id: user.id, email: user.email ?? "" };
}

function toSession(
  session: { access_token: string; refresh_token: string } | null,
): AuthSession | null {
  if (!session) return null;
  return { accessToken: session.access_token, refreshToken: session.refresh_token };
}

import type { Env } from "../../core/env";
import { authClient } from "../../external/auth/auth_client";
import type { AuthResult } from "../../external/auth/auth_port";
import type { CredentialsInput, RefreshInput } from "./schemas";

export async function signUp(env: Env, input: CredentialsInput): Promise<AuthResult> {
  return authClient(env).signUp(input.email, input.password);
}

export async function signIn(env: Env, input: CredentialsInput): Promise<AuthResult> {
  return authClient(env).signIn(input.email, input.password);
}

export async function refresh(env: Env, input: RefreshInput): Promise<AuthResult> {
  return authClient(env).refresh(input.refreshToken);
}

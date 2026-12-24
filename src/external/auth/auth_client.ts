import type { Env } from "../../core/env";
import { SupabaseAuthAdapter } from "./adapters/supabase_auth_adapter";
import type { AuthPort } from "./auth_port";

export const authClient = (env: Env): AuthPort => new SupabaseAuthAdapter(env);

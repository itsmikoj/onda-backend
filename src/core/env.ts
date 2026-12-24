import type { Context } from "hono";
import type { AuthUser } from "../external/auth/auth_port";

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ALLOWED_ORIGIN?: string;
  R2_BUCKET: R2Bucket;
}

export type AppEnv = {
  Bindings: Env;
  Variables: {
    user: AuthUser;
  };
};

export type AppContext = Context<AppEnv>;

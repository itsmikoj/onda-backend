import type { Env } from "../../core/env";
import { SupabaseAdapter } from "./adapters/supabase_adapter";
import type { DatabasePort } from "./database_port";

export const databaseClient = (env: Env): DatabasePort => new SupabaseAdapter(env);

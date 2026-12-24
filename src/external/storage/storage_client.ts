import type { Env } from "../../core/env";
import { R2Adapter } from "./adapters/r2_adapter";
import type { StoragePort } from "./storage_port";

export const storageClient = (env: Env): StoragePort => new R2Adapter(env.R2_BUCKET);

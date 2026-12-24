import { createMiddleware } from "hono/factory";
import { authClient } from "../external/auth/auth_client";
import type { AppEnv } from "./env";
import { UnauthorizedError } from "./errors";

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header("Authorization");
  const token = header?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    throw new UnauthorizedError("Missing Bearer token");
  }

  const user = await authClient(c.env).verifyAccessToken(token);
  c.set("user", user);
  await next();
});

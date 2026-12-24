import { Hono } from "hono";
import { requireAuth } from "../../core/auth_middleware";
import type { AppEnv } from "../../core/env";
import { parseJson } from "../../core/validation";
import { credentialsSchema, refreshSchema } from "./schemas";
import { refresh, signIn, signUp } from "./service";

export const authRouter = new Hono<AppEnv>();

authRouter.post("/signup", async (c) => {
  const input = await parseJson(c, credentialsSchema);
  const result = await signUp(c.env, input);
  return c.json(result, 201);
});

authRouter.post("/login", async (c) => {
  const input = await parseJson(c, credentialsSchema);
  const result = await signIn(c.env, input);
  return c.json(result);
});

authRouter.post("/refresh", async (c) => {
  const input = await parseJson(c, refreshSchema);
  const result = await refresh(c.env, input);
  return c.json(result);
});

authRouter.get("/me", requireAuth, (c) => c.json({ user: c.get("user") }));

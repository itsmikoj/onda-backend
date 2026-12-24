import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/core/env";

vi.mock("../src/external/auth/auth_client", () => ({
  authClient: () => ({ verifyAccessToken: async () => ({ id: "user-1", email: "a@b.com" }) }),
}));

const { default: app } = await import("../src/index");

const env: Env = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  R2_BUCKET: {} as R2Bucket,
};

describe("app", () => {
  beforeEach(() => vi.clearAllMocks());

  it("responds to health checks", async () => {
    const res = await app.request("/health", {}, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("requires a bearer token on /tracks", async () => {
    const res = await app.request("/tracks", {}, env);
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });
  });

  it("returns the authenticated user on /auth/me", async () => {
    const res = await app.request("/auth/me", { headers: { Authorization: "Bearer token" } }, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: { id: "user-1", email: "a@b.com" } });
  });

  it("returns a structured validation error", async () => {
    const res = await app.request(
      "/auth/login",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "bad" }) },
      env,
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "bad_request" } });
  });
});

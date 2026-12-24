import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./core/env";
import { errorHandler } from "./core/errors";
import { authRouter } from "./modules/auth/router";
import { tracksRouter } from "./modules/tracks/router";

const app = new Hono<AppEnv>();

app.onError(errorHandler);
app.use("*", (c, next) => cors({ origin: c.env.ALLOWED_ORIGIN ?? "*" })(c, next));
app.get("/health", (c) => c.json({ status: "ok" }));
app.route("/auth", authRouter);
app.route("/tracks", tracksRouter);

export default app;

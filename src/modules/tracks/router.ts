import { Hono } from "hono";
import { requireAuth } from "../../core/auth_middleware";
import type { AppContext, AppEnv } from "../../core/env";
import { BadRequestError, LengthRequiredError } from "../../core/errors";
import { parseJson, parseQuery, parseWith } from "../../core/validation";
import { databaseClient } from "../../external/database/database_client";
import { storageClient } from "../../external/storage/storage_client";
import { createTrackSchema, listTracksQuerySchema, uuidSchema } from "./schemas";
import {
  createTrack,
  deleteTrackById,
  getTrack,
  listTracks,
  streamTrack,
  uploadContent,
  type TrackContext,
} from "./service";

export const tracksRouter = new Hono<AppEnv>();

tracksRouter.use("*", requireAuth);

tracksRouter.get("/", async (c) => {
  const query = parseQuery(c, listTracksQuerySchema);
  const items = await listTracks(trackContext(c), query);
  return c.json({ items });
});

tracksRouter.post("/", async (c) => {
  const input = await parseJson(c, createTrackSchema);
  const track = await createTrack(trackContext(c), input);
  return c.json(track, 201);
});

tracksRouter.get("/:id", async (c) => {
  const id = parseWith(uuidSchema, c.req.param("id"));
  const track = await getTrack(trackContext(c), id);
  return c.json(track);
});

tracksRouter.put("/:id/content", async (c) => {
  const id = parseWith(uuidSchema, c.req.param("id"));
  const contentType = c.req.header("Content-Type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  const contentLengthHeader = c.req.header("Content-Length");
  if (contentLengthHeader === undefined || !/^\d+$/.test(contentLengthHeader)) {
    throw new LengthRequiredError();
  }
  if (!c.req.raw.body) {
    throw new BadRequestError("Request body is required");
  }

  const track = await uploadContent(
    trackContext(c),
    id,
    contentType,
    Number(contentLengthHeader),
    c.req.raw.body,
  );
  return c.json(track);
});

tracksRouter.get("/:id/stream", async (c) => {
  const id = parseWith(uuidSchema, c.req.param("id"));
  const result = await streamTrack(trackContext(c), id, c.req.header("Range"));

  const headers = new Headers({
    "Content-Type": result.contentType,
    "Accept-Ranges": "bytes",
    "Content-Length": String(result.length),
    "Cache-Control": "private, max-age=3600",
  });
  if (result.partial) {
    headers.set(
      "Content-Range",
      `bytes ${result.offset}-${result.offset + result.length - 1}/${result.totalSize}`,
    );
  }
  return new Response(result.object.body, {
    status: result.partial ? 206 : 200,
    headers,
  });
});

tracksRouter.delete("/:id", async (c) => {
  const id = parseWith(uuidSchema, c.req.param("id"));
  await deleteTrackById(trackContext(c), id);
  return c.body(null, 204);
});

function trackContext(c: AppContext): TrackContext {
  return {
    db: databaseClient(c.env),
    storage: storageClient(c.env),
    ownerId: c.get("user").id,
  };
}

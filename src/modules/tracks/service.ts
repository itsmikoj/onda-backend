import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  PayloadTooLargeError,
  RangeNotSatisfiableError,
} from "../../core/errors";
import type { DatabasePort } from "../../external/database/database_port";
import type { StorageObject, StoragePort } from "../../external/storage/storage_port";
import {
  ALLOWED_AUDIO_TYPES,
  CONTENT_TYPE_EXTENSIONS,
  MAX_TRACK_SIZE_BYTES,
  TrackStatus,
  type AllowedAudioType,
} from "./constants";
import { toTrackDTO, type TrackDTO, type TrackRow } from "./model";
import {
  deleteTrack,
  findTrackById,
  findTracksByOwner,
  insertTrack,
  updateTrack,
} from "./repository";
import type { CreateTrackInput, ListTracksQuery } from "./schemas";
import { parseRange } from "./utils/parse_range";

export interface TrackContext {
  db: DatabasePort;
  storage: StoragePort;
  ownerId: string;
}

export interface StreamResult {
  object: StorageObject;
  contentType: string;
  totalSize: number;
  length: number;
  offset: number;
  partial: boolean;
}

export async function createTrack(ctx: TrackContext, input: CreateTrackInput): Promise<TrackDTO> {
  const row = await insertTrack(ctx.db, {
    id: crypto.randomUUID(),
    owner_id: ctx.ownerId,
    title: input.title,
    artist: input.artist ?? null,
    duration_sec: input.durationSec ?? null,
    content_type: "",
    size_bytes: 0,
    storage_key: null,
    status: TrackStatus.Pending,
  });
  return toTrackDTO(row);
}

export async function listTracks(
  ctx: TrackContext,
  query: ListTracksQuery,
): Promise<TrackDTO[]> {
  const rows = await findTracksByOwner(ctx.db, ctx.ownerId, {
    limit: query.limit,
    offset: query.offset,
  });
  return rows.map(toTrackDTO);
}

export async function getTrack(ctx: TrackContext, id: string): Promise<TrackDTO> {
  return toTrackDTO(await getOwnedTrack(ctx, id));
}

export async function uploadContent(
  ctx: TrackContext,
  id: string,
  contentType: string,
  contentLength: number,
  body: ReadableStream | ArrayBuffer | Uint8Array,
): Promise<TrackDTO> {
  const track = await getOwnedTrack(ctx, id);
  if (track.status === TrackStatus.Ready) {
    throw new ConflictError("Track content has already been uploaded");
  }
  if (!isAllowedAudioType(contentType)) {
    throw new BadRequestError(`Unsupported audio content type: ${contentType}`);
  }
  if (contentLength <= 0) {
    throw new BadRequestError("Track content cannot be empty");
  }
  if (contentLength > MAX_TRACK_SIZE_BYTES) {
    throw new PayloadTooLargeError();
  }

  const storageKey = `tracks/${ctx.ownerId}/${track.id}.${CONTENT_TYPE_EXTENSIONS[contentType]}`;
  await ctx.storage.put(storageKey, body, { contentType });

  const updated = await updateTrack(ctx.db, track.id, {
    storage_key: storageKey,
    content_type: contentType,
    size_bytes: contentLength,
    status: TrackStatus.Ready,
  });
  return toTrackDTO(updated);
}

export async function streamTrack(
  ctx: TrackContext,
  id: string,
  rangeHeader: string | undefined,
): Promise<StreamResult> {
  const track = await getOwnedTrack(ctx, id);
  if (track.status !== TrackStatus.Ready || !track.storage_key) {
    throw new ConflictError("Track has no uploaded audio content");
  }

  const parsed = parseRange(rangeHeader, track.size_bytes);
  if (!parsed.ok) {
    if (parsed.reason === "unsatisfiable") {
      throw new RangeNotSatisfiableError(track.size_bytes);
    }
    throw new BadRequestError("Invalid Range header");
  }

  const partial = rangeHeader !== undefined;
  const object = await ctx.storage.get(track.storage_key, partial ? parsed.range : undefined);
  if (!object) {
    throw new NotFoundError("Audio file is missing from storage");
  }

  return {
    object,
    contentType: object.contentType ?? track.content_type,
    totalSize: track.size_bytes,
    length: object.range?.length ?? object.size,
    offset: partial ? parsed.range.offset : 0,
    partial,
  };
}

export async function deleteTrackById(ctx: TrackContext, id: string): Promise<void> {
  const track = await getOwnedTrack(ctx, id);
  if (track.storage_key) {
    await ctx.storage.delete(track.storage_key);
  }
  await deleteTrack(ctx.db, track.id);
}

async function getOwnedTrack(ctx: TrackContext, id: string): Promise<TrackRow> {
  const track = await findTrackById(ctx.db, id);
  if (!track || track.owner_id !== ctx.ownerId) {
    throw new NotFoundError("Track not found");
  }
  return track;
}

function isAllowedAudioType(contentType: string): contentType is AllowedAudioType {
  return (ALLOWED_AUDIO_TYPES as readonly string[]).includes(contentType);
}

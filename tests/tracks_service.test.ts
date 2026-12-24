import { describe, expect, it } from "vitest";
import { NotFoundError } from "../src/core/errors";
import type { DatabasePort, FindOptions } from "../src/external/database/database_port";
import type { StorageObject, StoragePort, StoragePutOptions } from "../src/external/storage/storage_port";
import { TrackStatus } from "../src/modules/tracks/constants";
import type { TrackRow } from "../src/modules/tracks/model";
import {
  createTrack,
  deleteTrackById,
  getTrack,
  streamTrack,
  uploadContent,
  type TrackContext,
} from "../src/modules/tracks/service";

function makeDatabase() {
  const rows: TrackRow[] = [];
  const db: DatabasePort = {
    async findMany<Row>(table: string, filters: Partial<Row>, options?: FindOptions) {
      expect(table).toBe("tracks");
      let result = rows.filter((row) =>
        Object.entries(filters).every(
          ([key, value]) => (row as unknown as Record<string, unknown>)[key] === value,
        ),
      ) as unknown as Row[];
      if (options?.orderBy) {
        result = [...result].sort((a, b) => {
          const aValue = (a as Record<string, unknown>)[options.orderBy!] as string;
          const bValue = (b as Record<string, unknown>)[options.orderBy!] as string;
          return options.ascending ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        });
      }
      return result.slice(options?.offset ?? 0, options?.limit ?? result.length);
    },
    async findOne<Row>(table: string, filters: Partial<Row>) {
      const found = await db.findMany<Row>(table, filters, { limit: 1 });
      return found[0] ?? null;
    },
    async insert<Row>(table: string, values: Partial<Row>) {
      expect(table).toBe("tracks");
      const row = { ...values, created_at: "2026-12-24T00:00:00Z" } as unknown as TrackRow;
      rows.push(row);
      return row as unknown as Row;
    },
    async update<Row>(table: string, id: string, values: Partial<Row>) {
      expect(table).toBe("tracks");
      const index = rows.findIndex((row) => row.id === id);
      if (index === -1) throw new Error("Track not found");
      rows[index] = { ...rows[index]!, ...(values as Partial<TrackRow>) };
      return rows[index]! as unknown as Row;
    },
    async delete(table: string, id: string) {
      expect(table).toBe("tracks");
      const index = rows.findIndex((row) => row.id === id);
      if (index !== -1) rows.splice(index, 1);
    },
  };
  return { db, rows };
}

function makeStorage() {
  const objects = new Map<string, { bytes: Uint8Array; contentType?: string }>();
  const storage: StoragePort = {
    async put(key: string, body: ReadableStream | ArrayBuffer | Uint8Array, options: StoragePutOptions) {
      const bytes =
        body instanceof Uint8Array
          ? body
          : body instanceof ArrayBuffer
            ? new Uint8Array(body)
            : new Uint8Array(await new Response(body).arrayBuffer());
      objects.set(key, { bytes, contentType: options.contentType });
    },
    async get(key: string, range?: { offset: number; length: number }): Promise<StorageObject | null> {
      const found = objects.get(key);
      if (!found) return null;
      const slice = range
        ? found.bytes.slice(range.offset, range.offset + range.length)
        : found.bytes;
      return {
        body: new Response(slice).body!,
        size: found.bytes.byteLength,
        ...(range ? { range } : {}),
        contentType: found.contentType,
      };
    },
    async delete(key: string) {
      objects.delete(key);
    },
  };
  return { storage, objects };
}

describe("tracks service", () => {
  it("creates, uploads, streams with range and deletes a track", async () => {
    const { db } = makeDatabase();
    const { storage, objects } = makeStorage();
    const ctx: TrackContext = { db, storage, ownerId: "owner-1" };

    const created = await createTrack(ctx, { title: "Song", artist: "Artist" });
    expect(created.status).toBe(TrackStatus.Pending);

    const audio = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const uploaded = await uploadContent(ctx, created.id, "audio/mpeg", audio.byteLength, audio);
    expect(uploaded.status).toBe(TrackStatus.Ready);
    expect(uploaded.sizeBytes).toBe(10);
    expect(objects.size).toBe(1);

    const full = await streamTrack(ctx, created.id, undefined);
    expect(full.partial).toBe(false);
    expect(full.length).toBe(10);
    expect(new Uint8Array(await new Response(full.object.body).arrayBuffer())).toEqual(audio);

    const partial = await streamTrack(ctx, created.id, "bytes=2-5");
    expect(partial.partial).toBe(true);
    expect(partial.offset).toBe(2);
    expect(partial.length).toBe(4);
    expect(new Uint8Array(await new Response(partial.object.body).arrayBuffer())).toEqual(
      audio.slice(2, 6),
    );

    await deleteTrackById(ctx, created.id);
    expect(objects.size).toBe(0);
    await expect(getTrack(ctx, created.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("hides tracks from other owners", async () => {
    const { db } = makeDatabase();
    const { storage } = makeStorage();
    const owner = { db, storage, ownerId: "owner-1" };
    const other = { db, storage, ownerId: "owner-2" };

    const created = await createTrack(owner, { title: "Private song" });
    await expect(getTrack(other, created.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(deleteTrackById(other, created.id)).rejects.toBeInstanceOf(NotFoundError);
  });
});

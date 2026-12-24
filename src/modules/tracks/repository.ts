import type { DatabasePort, FindOptions } from "../../external/database/database_port";
import { TRACKS_TABLE } from "./constants";
import type { TrackRow } from "./model";

export function findTracksByOwner(
  db: DatabasePort,
  ownerId: string,
  options: FindOptions,
): Promise<TrackRow[]> {
  return db.findMany<TrackRow>(TRACKS_TABLE, { owner_id: ownerId }, {
    ...options,
    orderBy: "created_at",
    ascending: false,
  });
}

export function findTrackById(db: DatabasePort, id: string): Promise<TrackRow | null> {
  return db.findOne<TrackRow>(TRACKS_TABLE, { id });
}

export function insertTrack(
  db: DatabasePort,
  values: Omit<TrackRow, "created_at">,
): Promise<TrackRow> {
  return db.insert<TrackRow>(TRACKS_TABLE, values);
}

export function updateTrack(
  db: DatabasePort,
  id: string,
  values: Partial<TrackRow>,
): Promise<TrackRow> {
  return db.update<TrackRow>(TRACKS_TABLE, id, values);
}

export function deleteTrack(db: DatabasePort, id: string): Promise<void> {
  return db.delete(TRACKS_TABLE, id);
}

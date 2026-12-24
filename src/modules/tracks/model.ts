import type { TrackStatus } from "./constants";

export interface TrackRow {
  id: string;
  owner_id: string;
  title: string;
  artist: string | null;
  duration_sec: number | null;
  content_type: string;
  size_bytes: number;
  storage_key: string | null;
  status: TrackStatus;
  created_at: string;
}

export interface TrackDTO {
  id: string;
  title: string;
  artist: string | null;
  durationSec: number | null;
  contentType: string;
  sizeBytes: number;
  status: TrackStatus;
  createdAt: string;
}

export function toTrackDTO(row: TrackRow): TrackDTO {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    durationSec: row.duration_sec,
    contentType: row.content_type,
    sizeBytes: row.size_bytes,
    status: row.status,
    createdAt: row.created_at,
  };
}

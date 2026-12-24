export const TrackStatus = {
  Pending: "pending",
  Ready: "ready",
} as const;

export type TrackStatus = (typeof TrackStatus)[keyof typeof TrackStatus];

export const ALLOWED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/flac",
  "audio/webm",
] as const;

export type AllowedAudioType = (typeof ALLOWED_AUDIO_TYPES)[number];

export const CONTENT_TYPE_EXTENSIONS: Record<AllowedAudioType, string> = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/flac": "flac",
  "audio/webm": "webm",
};

export const MAX_TRACK_SIZE_BYTES = 50 * 1024 * 1024;
export const TRACKS_TABLE = "tracks";

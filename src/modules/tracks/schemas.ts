import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const createTrackSchema = z.object({
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200).optional(),
  durationSec: z.number().int().positive().max(36000).optional(),
});

export const listTracksQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type CreateTrackInput = z.infer<typeof createTrackSchema>;
export type ListTracksQuery = z.infer<typeof listTracksQuerySchema>;

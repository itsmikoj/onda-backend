import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export type CredentialsInput = z.infer<typeof credentialsSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;

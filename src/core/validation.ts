import type { z } from "zod";
import type { AppContext } from "./env";
import { BadRequestError } from "./errors";

export function parseWith<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestError("Invalid request", result.error.issues);
  }
  return result.data;
}

export async function parseJson<T extends z.ZodType>(
  c: AppContext,
  schema: T,
): Promise<z.output<T>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new BadRequestError("Request body must be valid JSON");
  }
  return parseWith(schema, body);
}

export function parseQuery<T extends z.ZodType>(c: AppContext, schema: T): z.output<T> {
  return parseWith(schema, c.req.query());
}

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "../../../core/env";
import { ExternalError, NotFoundError } from "../../../core/errors";
import type { DatabasePort, FindOptions } from "../database_port";

export class SupabaseAdapter implements DatabasePort {
  private readonly client: SupabaseClient;

  constructor(env: Env) {
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async findMany<Row>(
    table: string,
    filters: Partial<Row>,
    options: FindOptions = {},
  ): Promise<Row[]> {
    let query = this.client.from(table).select("*");
    for (const [column, value] of Object.entries(filters)) {
      if (value !== undefined) {
        query = query.eq(column, value as string | number | boolean);
      }
    }
    if (options.orderBy) {
      query = query.order(options.orderBy, { ascending: options.ascending ?? false });
    }
    if (options.offset !== undefined || options.limit !== undefined) {
      const limit = options.limit ?? 50;
      const offset = options.offset ?? 0;
      query = query.range(offset, offset + limit - 1);
    }

    const { data, error } = await query;
    if (error) throw new ExternalError(error.message);
    return (data ?? []) as Row[];
  }

  async findOne<Row>(table: string, filters: Partial<Row>): Promise<Row | null> {
    const rows = await this.findMany<Row>(table, filters, { limit: 1 });
    return rows[0] ?? null;
  }

  async insert<Row>(table: string, values: Partial<Row>): Promise<Row> {
    const { data, error } = await this.client
      .from(table)
      .insert(values as Record<string, unknown>)
      .select()
      .single();
    if (error) throw new ExternalError(error.message);
    return data as Row;
  }

  async update<Row>(table: string, id: string, values: Partial<Row>): Promise<Row> {
    const { data, error } = await this.client
      .from(table)
      .update(values as Record<string, unknown>)
      .eq("id", id)
      .select()
      .single();
    if (error?.code === "PGRST116") throw new NotFoundError();
    if (error) throw new ExternalError(error.message);
    return data as Row;
  }

  async delete(table: string, id: string): Promise<void> {
    const { error } = await this.client.from(table).delete().eq("id", id);
    if (error) throw new ExternalError(error.message);
  }
}

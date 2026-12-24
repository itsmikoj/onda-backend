export interface FindOptions {
  limit?: number;
  offset?: number;
  orderBy?: string;
  ascending?: boolean;
}

export interface DatabasePort {
  findMany<Row>(table: string, filters: Partial<Row>, options?: FindOptions): Promise<Row[]>;
  findOne<Row>(table: string, filters: Partial<Row>): Promise<Row | null>;
  insert<Row>(table: string, values: Partial<Row>): Promise<Row>;
  update<Row>(table: string, id: string, values: Partial<Row>): Promise<Row>;
  delete(table: string, id: string): Promise<void>;
}

export interface StoragePutOptions {
  contentType: string;
}

export interface StorageObject {
  body: ReadableStream;
  /** Full object size in bytes. */
  size: number;
  /** Returned byte subset when a range was requested. */
  range?: { offset: number; length: number };
  contentType?: string;
}

export interface StoragePort {
  put(key: string, body: ReadableStream | ArrayBuffer | Uint8Array, options: StoragePutOptions): Promise<void>;
  get(key: string, range?: { offset: number; length: number }): Promise<StorageObject | null>;
  delete(key: string): Promise<void>;
}

import { ExternalError } from "../../../core/errors";
import type { StorageObject, StoragePort, StoragePutOptions } from "../storage_port";

export class R2Adapter implements StoragePort {
  constructor(private readonly bucket: R2Bucket) {}

  async put(
    key: string,
    body: ReadableStream | ArrayBuffer | Uint8Array,
    options: StoragePutOptions,
  ): Promise<void> {
    try {
      await this.bucket.put(key, body, { httpMetadata: { contentType: options.contentType } });
    } catch (error) {
      throw new ExternalError(`Failed to upload to R2: ${String(error)}`);
    }
  }

  async get(key: string, range?: { offset: number; length: number }): Promise<StorageObject | null> {
    try {
      const object = await this.bucket.get(key, range ? { range } : undefined);
      if (!object) return null;
      const objectRange = object.range;
      const returnedRange =
        objectRange && "offset" in objectRange && objectRange.offset !== undefined
          ? {
              offset: objectRange.offset,
              length: objectRange.length ?? object.size - objectRange.offset,
            }
          : undefined;
      return {
        body: object.body,
        size: object.size,
        ...(returnedRange ? { range: returnedRange } : {}),
        contentType: object.httpMetadata?.contentType,
      };
    } catch (error) {
      throw new ExternalError(`Failed to read from R2: ${String(error)}`);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.bucket.delete(key);
    } catch (error) {
      throw new ExternalError(`Failed to delete from R2: ${String(error)}`);
    }
  }
}

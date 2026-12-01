import { sha256 } from "@noble/hashes/sha2.js";
import { STORAGE_CHUNK_SIZE } from "./schema";

export async function sha256Blob(
  blob: Blob,
  options: { chunkSize?: number; signal?: AbortSignal } = {},
): Promise<string> {
  const chunkSize = options.chunkSize ?? STORAGE_CHUNK_SIZE;
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) {
    throw new RangeError("Chunk size must be a positive safe integer.");
  }

  const hash = sha256.create();
  for (let offset = 0; offset < blob.size; offset += chunkSize) {
    if (options.signal?.aborted) {
      throw new DOMException("Hashing was cancelled.", "AbortError");
    }
    const bytes = new Uint8Array(
      await blob.slice(offset, Math.min(offset + chunkSize, blob.size)).arrayBuffer(),
    );
    hash.update(bytes);
  }

  return Array.from(hash.digest(), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

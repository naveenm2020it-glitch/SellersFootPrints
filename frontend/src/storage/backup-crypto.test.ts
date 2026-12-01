import { describe, expect, it } from "vitest";
import {
  createBackupEncryptionContext,
  decryptBackupChunk,
  encryptBackupChunk,
  restoreBackupEncryptionContext,
} from "./backup-crypto";

describe("encrypted backup chunks", () => {
  it("encrypts and decrypts chunks with the archive passphrase", async () => {
    const context = await createBackupEncryptionContext(
      "correct horse battery staple",
      "archive-test-1",
    );
    const plaintext = new TextEncoder().encode("synthetic backup content");
    const encrypted = await encryptBackupChunk(context, 0, plaintext);
    const restoreContext = await restoreBackupEncryptionContext(
      "correct horse battery staple",
      context.header,
    );
    const restored = await decryptBackupChunk(restoreContext, 0, encrypted);

    expect(new TextDecoder().decode(restored)).toBe("synthetic backup content");
    expect(encrypted).not.toEqual(plaintext);
  });

  it("rejects a wrong passphrase and modified ciphertext", async () => {
    const context = await createBackupEncryptionContext(
      "correct horse battery staple",
      "archive-test-2",
    );
    const encrypted = await encryptBackupChunk(
      context,
      0,
      new TextEncoder().encode("synthetic"),
    );
    const wrongContext = await restoreBackupEncryptionContext(
      "this is a different passphrase",
      context.header,
    );
    const tampered = encrypted.slice();
    tampered[0] ^= 1;

    await expect(decryptBackupChunk(wrongContext, 0, encrypted)).rejects.toThrow();
    await expect(decryptBackupChunk(context, 0, tampered)).rejects.toThrow();
  });

  it("rejects a chunk decrypted with the wrong sequence number", async () => {
    const context = await createBackupEncryptionContext(
      "correct horse battery staple",
      "archive-test-order",
    );
    const encrypted = await encryptBackupChunk(
      context,
      0,
      new TextEncoder().encode("sequence-bound payload"),
    );

    await expect(decryptBackupChunk(context, 1, encrypted)).rejects.toThrow();
  });

  it("uses a distinct nonce for each chunk number", async () => {
    const context = await createBackupEncryptionContext(
      "correct horse battery staple",
      "archive-test-3",
    );
    const plaintext = new TextEncoder().encode("same synthetic payload");
    const first = await encryptBackupChunk(context, 0, plaintext);
    const second = await encryptBackupChunk(context, 1, plaintext);

    expect(first).not.toEqual(second);
  });
});

export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_KDF_ITERATIONS = 600_000;
export const BACKUP_CHUNK_SIZE = 1024 * 1024;

export interface BackupEncryptionHeader {
  format: "SFPBACKUP";
  version: 1;
  archiveId: string;
  cipher: "AES-256-GCM";
  kdf: "PBKDF2-HMAC-SHA-256";
  iterations: number;
  salt: string;
  noncePrefix: string;
  chunkSize: number;
}

export interface BackupEncryptionContext {
  header: BackupEncryptionHeader;
  key: CryptoKey;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})+$/i.test(value)) {
    throw new Error("The backup encryption header contains invalid binary metadata.");
  }
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function requireWebCrypto(): Crypto {
  if (
    typeof globalThis.crypto === "undefined" ||
    !globalThis.crypto.subtle ||
    typeof globalThis.crypto.getRandomValues !== "function"
  ) {
    throw new Error("Secure browser cryptography is unavailable in this context.");
  }
  return globalThis.crypto;
}

function makeIv(prefix: Uint8Array, chunkIndex: number): Uint8Array {
  if (prefix.length !== 8) throw new Error("Invalid backup nonce prefix.");
  if (!Number.isSafeInteger(chunkIndex) || chunkIndex < 0 || chunkIndex > 0xffffffff) {
    throw new RangeError("Backup contains too many encrypted chunks.");
  }
  const iv = new Uint8Array(12);
  iv.set(prefix, 0);
  new DataView(iv.buffer).setUint32(8, chunkIndex, false);
  return iv;
}

function makeAdditionalData(archiveId: string, chunkIndex: number): Uint8Array {
  return new TextEncoder().encode(
    "SFPBACKUP|1|" + archiveId + "|" + chunkIndex.toString(10),
  );
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  if (passphrase.length < 12) {
    throw new Error("Use a backup passphrase with at least 12 characters.");
  }
  const cryptoApi = requireWebCrypto();
  const material = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(new TextEncoder().encode(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return cryptoApi.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function createBackupEncryptionContext(
  passphrase: string,
  archiveId: string,
): Promise<BackupEncryptionContext> {
  if (!archiveId.trim()) throw new TypeError("An archive ID is required.");
  const cryptoApi = requireWebCrypto();
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const noncePrefix = cryptoApi.getRandomValues(new Uint8Array(8));
  const header: BackupEncryptionHeader = {
    format: "SFPBACKUP",
    version: BACKUP_FORMAT_VERSION,
    archiveId,
    cipher: "AES-256-GCM",
    kdf: "PBKDF2-HMAC-SHA-256",
    iterations: BACKUP_KDF_ITERATIONS,
    salt: bytesToHex(salt),
    noncePrefix: bytesToHex(noncePrefix),
    chunkSize: BACKUP_CHUNK_SIZE,
  };
  const key = await deriveKey(passphrase, salt, BACKUP_KDF_ITERATIONS);
  return { header, key };
}

export async function restoreBackupEncryptionContext(
  passphrase: string,
  header: BackupEncryptionHeader,
): Promise<BackupEncryptionContext> {
  if (
    header.format !== "SFPBACKUP" ||
    header.version !== BACKUP_FORMAT_VERSION ||
    header.cipher !== "AES-256-GCM" ||
    header.kdf !== "PBKDF2-HMAC-SHA-256" ||
    header.iterations !== BACKUP_KDF_ITERATIONS ||
    header.chunkSize !== BACKUP_CHUNK_SIZE ||
    !header.archiveId
  ) {
    throw new Error("The backup uses an unsupported or invalid encryption format.");
  }
  const salt = hexToBytes(header.salt);
  if (salt.length !== 16 || hexToBytes(header.noncePrefix).length !== 8) {
    throw new Error("The backup encryption header is invalid.");
  }
  const key = await deriveKey(passphrase, salt, header.iterations);
  return { header, key };
}

export async function encryptBackupChunk(
  context: BackupEncryptionContext,
  chunkIndex: number,
  plaintext: Uint8Array,
): Promise<Uint8Array<ArrayBuffer>> {
  if (plaintext.byteLength > context.header.chunkSize) {
    throw new RangeError("Backup plaintext chunk exceeds the configured chunk size.");
  }
  const cryptoApi = requireWebCrypto();
  const iv = makeIv(hexToBytes(context.header.noncePrefix), chunkIndex);
  const ciphertext = await cryptoApi.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(
        makeAdditionalData(context.header.archiveId, chunkIndex),
      ),
      tagLength: 128,
    },
    context.key,
    toArrayBuffer(plaintext),
  );
  return new Uint8Array(ciphertext);
}

export async function decryptBackupChunk(
  context: BackupEncryptionContext,
  chunkIndex: number,
  ciphertext: Uint8Array,
): Promise<Uint8Array<ArrayBuffer>> {
  const cryptoApi = requireWebCrypto();
  const iv = makeIv(hexToBytes(context.header.noncePrefix), chunkIndex);
  const plaintext = await cryptoApi.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(
        makeAdditionalData(context.header.archiveId, chunkIndex),
      ),
      tagLength: 128,
    },
    context.key,
    toArrayBuffer(ciphertext),
  );
  return new Uint8Array(plaintext);
}

import { afterEach, describe, expect, it, vi } from "vitest";
import { getStorageDiagnostics, requestPersistentStorage } from "./manager";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser storage diagnostics", () => {
  it("reports quota estimates and granted persistence", async () => {
    vi.stubGlobal("navigator", {
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 25, quota: 100 }),
        persisted: vi.fn().mockResolvedValue(true),
        persist: vi.fn().mockResolvedValue(true),
      },
    });

    await expect(getStorageDiagnostics()).resolves.toEqual({
      supported: true,
      usageBytes: 25,
      quotaBytes: 100,
      usageRatio: 0.25,
      persistence: "granted",
    });
    await expect(requestPersistentStorage()).resolves.toBe("granted");
  });

  it("distinguishes denied persistence from unsupported storage", async () => {
    vi.stubGlobal("navigator", {
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 20, quota: 0 }),
        persisted: vi.fn().mockResolvedValue(false),
        persist: vi.fn().mockResolvedValue(false),
      },
    });

    await expect(getStorageDiagnostics()).resolves.toMatchObject({
      supported: true,
      usageBytes: 20,
      quotaBytes: 0,
      usageRatio: null,
      persistence: "not-granted",
    });
    await expect(requestPersistentStorage()).resolves.toBe("not-granted");

    vi.stubGlobal("navigator", {});
    await expect(getStorageDiagnostics()).resolves.toMatchObject({
      supported: false,
      persistence: "unsupported",
    });
    await expect(requestPersistentStorage()).resolves.toBe("unsupported");
  });

  it("reports storage API failures without inventing estimates", async () => {
    vi.stubGlobal("navigator", {
      storage: {
        estimate: vi.fn().mockRejectedValue(new Error("unavailable")),
        persisted: vi.fn().mockRejectedValue(new Error("unavailable")),
        persist: vi.fn().mockRejectedValue(new Error("unavailable")),
      },
    });

    await expect(getStorageDiagnostics()).resolves.toMatchObject({
      supported: true,
      usageBytes: null,
      quotaBytes: null,
      usageRatio: null,
      persistence: "error",
    });
    await expect(requestPersistentStorage()).resolves.toBe("error");
  });
});

import { it, expect, vi, afterEach } from "vitest";
import { readiness } from "./status";
afterEach(() => {
  vi.unstubAllGlobals();
});
it("rejects unavailable service", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
  await expect(readiness()).rejects.toThrow();
});

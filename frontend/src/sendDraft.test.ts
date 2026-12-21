import { afterEach, expect, test, vi } from "vitest";
import { sendDraft } from "./sendDraft";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup(status: number, headers?: HeadersInit) {
  vi.useFakeTimers();
  const request = vi
    .fn()
    .mockResolvedValue(new Response(null, { status, headers }));
  vi.stubGlobal("fetch", request);
  const controller = new AbortController();
  const run = () =>
    sendDraft(
      "/assets/",
      { "Idempotency-Key": "same" },
      "{}",
      controller.signal,
      vi.fn(),
    );
  return { request, controller, run };
}

test("temporary failures wait one and two seconds before stopping", async () => {
  const { request, run } = setup(503);
  const result = expect(run()).rejects.toThrow("failed");
  await vi.advanceTimersByTimeAsync(999);
  expect(request).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(2000);
  expect(request).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  await result;
  expect(request).toHaveBeenCalledTimes(3);
});

test("leaving the queue prevents the next POST", async () => {
  const { controller, request, run } = setup(502);
  const result = expect(run()).rejects.toMatchObject({ name: "AbortError" });
  await vi.advanceTimersByTimeAsync(500);
  controller.abort();
  expect(vi.getTimerCount()).toBe(0);
  await result;
  expect(request).toHaveBeenCalledTimes(1);
});

test.each([400, 401, 403, 409, 429, 503])(
  "stops on %i or a server delay",
  async (status) => {
    const { request, run } = setup(
      status,
      status === 503 ? { "Retry-After": "60" } : undefined,
    );
    await expect(run()).rejects.toThrow(status === 400 ? "invalid" : "failed");
    expect(request).toHaveBeenCalledTimes(1);
  },
);

test("cancellation wins over a late response so the same draft can be replayed", async () => {
  const { controller, request, run } = setup(201);
  const result = run();
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  expect(request).toHaveBeenCalledTimes(1);
});

test("a validation response with Retry-After stops the batch", async () => {
  const { run, request } = setup(400, { "Retry-After": "30" });
  await expect(run()).rejects.toThrow("failed");
  expect(request).toHaveBeenCalledTimes(1);
});

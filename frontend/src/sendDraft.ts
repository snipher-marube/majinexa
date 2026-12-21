export async function sendDraft(
  url: string,
  headers: Record<string, string>,
  body: string,
  signal: AbortSignal,
  onRetry: () => void,
) {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    const timeout = AbortSignal.timeout(15000);
    let response: Response | undefined;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.any([signal, timeout]),
      });
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof TypeError) && !timeout.aborted) throw error;
    }
    signal.throwIfAborted();
    if (response?.status === 201) return;
    if (
      response &&
      (response.headers.has("Retry-After") ||
        ![408, 500, 502, 503, 504].includes(response.status))
    ) {
      throw Error(
        response.status === 400 && !response.headers.has("Retry-After")
          ? "invalid"
          : "failed",
      );
    }
    if (attempt === 2) throw Error("failed");
    onRetry();
    await new Promise<void>((resolve, reject) => {
      signal.throwIfAborted();
      const timer = setTimeout(
        () => {
          signal.removeEventListener("abort", cancel);
          resolve();
        },
        1000 * 2 ** attempt,
      );
      function cancel() {
        clearTimeout(timer);
        reject(signal.reason);
      }
      signal.addEventListener("abort", cancel, { once: true });
    });
  }
}

export async function readiness() {
  const response = await fetch("/api/v1/ready/", {
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok || (await response.json()).status !== "ready")
    throw Error("Unavailable");
  return true;
}

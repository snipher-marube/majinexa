import { expect, test } from "@playwright/test";

test("offline shell keeps language but no institutional records", async ({
  page,
  context,
}) => {
  let signed = true;
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (data: object) => route.fulfill({ json: data });
    if (path.endsWith("/ready/")) return json({ status: "ready" });
    if (path.endsWith("/session/"))
      return signed
        ? json({ user_id: "synthetic-user" })
        : route.fulfill({ status: 403 });
    if (path.endsWith("/organizations/"))
      return json({
        results: [{ id: "team", name: "Private organization", role: "viewer" }],
      });
    return json({
      count: 1,
      results: [
        {
          id: "demo",
          code: "PRIVATE-01",
          name: "Private well",
          kind: "well",
          status: "working",
        },
      ],
    });
  });
  await page.goto("/");
  await expect(page.getByText("Private well", { exact: true })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.getByText("Private well", { exact: true })).toBeVisible();
  await page.getByText("Kiswahili").click();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open("majinexa-device");
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const read = db
          .transaction("preferences")
          .objectStore("preferences")
          .getAll();
        return new Promise((resolve) => {
          read.onsuccess = () => {
            db.close();
            resolve(read.result);
          };
        });
      }),
    )
    .toEqual([{ key: "language", value: "sw" }]);
  await context.setOffline(true);
  await expect(page.getByText("Huna muunganisho")).toBeVisible();
  await expect(page.getByText("Private well")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Huna muunganisho")).toBeVisible();
  const paths = await page.evaluate(async () => {
    const paths = [];
    for (const name of await caches.keys())
      for (const req of await (await caches.open(name)).keys())
        paths.push(new URL(req.url).pathname);
    return paths;
  });
  expect(paths).toContain("/index.html");
  for (const path of paths)
    expect(path).toMatch(
      /^\/(index\.html|assets\/index-[\w-]+\.(js|css)|icon-(192|512)\.png|majinexa\.svg|manifest\.webmanifest|registerSW\.js)$/,
    );
  signed = false;
  await context.setOffline(false);
  await expect(page.getByLabel("Jina la mtumiaji")).toBeVisible();
  await expect(page.getByText("Private well")).toHaveCount(0);
});

test("sign-out survives an offline reload and API paths stay network-only", async ({
  page,
  context,
}) => {
  let signed = true;
  await page.route("**/api/v1/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/csrf/"))
      return route.fulfill({
        status: 204,
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (path.endsWith("/session/")) {
      if (request.method() === "DELETE") {
        signed = false;
        return route.fulfill({ status: 204 });
      }
      return signed
        ? route.fulfill({ json: { user_id: "owner" } })
        : route.fulfill({ status: 403 });
    }
    if (path.endsWith("/ready/"))
      return route.fulfill({ json: { status: "ready" } });
    return route.fulfill({ json: { results: [] } });
  });
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Username")).toBeVisible();
  await page.unroute("**/api/v1/**");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("You’re offline")).toBeVisible();
  await expect(page.getByLabel("Username")).toHaveCount(0);
  expect(
    await page.evaluate(async () =>
      fetch("/api/v1/session/").then(
        () => true,
        () => false,
      ),
    ),
  ).toBe(false);
});

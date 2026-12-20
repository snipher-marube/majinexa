import { expect, test } from "@playwright/test";

test("offline drafts survive reload and are isolated by account", async ({
  context,
  page,
}) => {
  let user = "manager";
  let allowed = true;
  let keyByte = "a";
  const keys: string[] = [];
  await page.route("**/api/v1/**", (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (data: object) => route.fulfill({ json: data });
    if (path.endsWith("/session/"))
      return route.fulfill({
        json: { user_id: user },
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (path.endsWith("/ready/")) return json({ status: "ready" });
    if (path.endsWith("/organizations/"))
      return json({ results: [{ id: "one", name: "Team", role: "manager" }] });
    if (path.endsWith("/draft-key/"))
      return allowed
        ? json({ user_id: user, key: btoa(keyByte.repeat(32)) })
        : route.fulfill({ status: 403 });
    if (req.method() === "POST") {
      expect(req.headers()["x-draft-owner"]).toBe("manager");
      expect(req.postDataJSON().code).toBe("W-02");
      keys.push(req.headers()["idempotency-key"]);
      return keys.length <= 3 || keys.length === 5
        ? route.abort("failed")
        : keys.length === 4
          ? route.fulfill({ status: 403 })
          : route.fulfill({ status: 201, json: { id: "created" } });
    }
    return json({ count: 0, results: [] });
  });
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Field mode").click();
  await expect(button("Save on device")).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();
  for (const [name, value] of Object.entries({
    name: "Private water point",
    code: "W-02",
    operator: "Group",
    owner: "County",
    latitude: "0",
    longitude: "36",
  }))
    await page.locator('input[name="' + name + '"]').fill(value);
  await page.locator('input[name="owner"]').fill("   ");
  await button("Save on device").click();
  await expect(page.getByText(/Names cannot be blank/)).toBeVisible();
  await page.locator('input[name="owner"]').fill("County");
  await button("Save on device").click();
  await expect(page.getByText("Draft saved on this device.")).toBeVisible();
  const metadata = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("majinexa-device");
      req.onsuccess = () => resolve(req.result);
    });
    const all = db.transaction("drafts").objectStore("drafts").getAll();
    return new Promise((resolve) => {
      all.onsuccess = () => {
        const record = all.result[0];
        const damaged = { ...record, id: crypto.randomUUID() };
        db.transaction("drafts", "readwrite")
          .objectStore("drafts")
          .add(damaged);
        db.close();
        resolve([
          Object.keys(record).sort(),
          record.ciphertext instanceof ArrayBuffer,
        ]);
      };
    });
  });
  expect(metadata).toEqual([["ciphertext", "id", "iv", "scope"], true]);
  await page.reload();
  await expect(page.getByText("You’re offline")).toBeVisible();
  user = "different";
  await context.setOffline(false);
  await button("Review drafts").click();
  await expect(page.getByText(/No pending drafts/)).toBeVisible();
  user = "manager";
  allowed = false;
  await page.reload();
  await button("Review drafts").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByText(/Private water point/)).toHaveCount(0);
  allowed = true;
  keyByte = "b";
  await button("Review drafts").click();
  await expect(page.getByText(/Draft could not be verified/)).toContainText(
    "(2)",
  );
  await expect(button("Send to register")).toHaveCount(0);
  keyByte = "a";
  await button("Recheck drafts").click();
  await expect(page.getByText(/Draft could not be verified/)).toContainText(
    "(1)",
  );
  await expect(page.getByText(/Private water point/)).toBeVisible();
  await button("Send to register").click();
  await expect(page.getByText(/Retrying this draft/)).toBeVisible();
  await expect(page.getByText(/Could not complete/)).toBeVisible({
    timeout: 8000,
  });
  expect(keys).toHaveLength(3);
  await page.reload();
  await button("Review drafts").click();
  await button("Send to register").click();
  await expect(page.getByText(/Could not complete/)).toBeVisible();
  expect(keys).toHaveLength(4);
  await button("Send to register").click();
  await expect(page.getByText(/Draft could not be verified/)).toBeVisible();
  await expect(button("Send to register")).toHaveCount(0);
  expect(keys).toHaveLength(6);
  expect(keys[0]).toMatch(/^[a-f0-9-]{36}$/);
  expect(new Set(keys).size).toBe(1);
});

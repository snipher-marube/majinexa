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
      return keys.length <= 4 || keys.length === 6
        ? route.abort("failed")
        : keys.length === 5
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
  await expect(page.getByText(/Pending drafts · 0\/100/)).toBeVisible();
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
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name !== "drafts") return original.apply(this, args);
      IDBObjectStore.prototype.add = original;
      throw new DOMException("Storage full", "QuotaExceededError");
    };
  });
  await button("Save on device").click();
  await expect(page.getByText(/Free device space/)).toBeVisible();
  await expect(page.locator('input[name="code"]')).toHaveValue("W-02");
  await button("Save on device").click();
  await expect(page.getByText("Draft saved on this device.")).toBeVisible();
  await expect(page.getByText(/Pending drafts · 1\/100/)).toBeVisible();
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
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(page.getByText(/Private water point/)).toHaveCount(0);
  allowed = false;
  await button("Review drafts").click();
  await expect(page.getByText(/Could not complete/)).toBeVisible();
  allowed = true;
  await button("Review drafts").click();
  await button("Send to register").click();
  await expect(page.getByText(/Retrying this draft/)).toBeVisible();
  await button("Stop upload").click();
  await expect(page.getByText(/Upload stopped/)).toBeVisible();
  await expect(button("Send to register")).toBeEnabled();
  expect(keys).toHaveLength(1);
  await button("Send to register").click();
  await expect(page.getByText(/Could not complete/)).toBeVisible({
    timeout: 8000,
  });
  expect(keys).toHaveLength(4);
  await page.reload();
  await button("Review drafts").click();
  await button("Send to register").click();
  await expect(page.getByText(/Could not complete/)).toBeVisible();
  expect(keys).toHaveLength(5);
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function (...args) {
      if (this.name !== "drafts") return original.apply(this, args);
      IDBObjectStore.prototype.delete = original;
      throw new DOMException("Storage unavailable", "AbortError");
    };
  });
  await button("Send to register").click();
  await expect(page.getByText(/register accepted this draft/)).toBeVisible();
  expect(keys).toHaveLength(7);
  await page.reload();
  await button("Review drafts").click();
  await button("Send to register").click();
  await expect(page.getByText(/Draft could not be verified/)).toBeVisible();
  await expect(button("Send to register")).toHaveCount(0);
  expect(keys).toHaveLength(8);
  expect(keys[0]).toMatch(/^[a-f0-9-]{36}$/);
  expect(new Set(keys).size).toBe(1);
});

test("concurrent tabs cannot exceed the scoped draft limit", async ({
  page,
  context,
}) => {
  let user = "manager";
  await context.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    let json: object = { results: [], count: 0 };
    if (path.endsWith("/session/")) json = { user_id: user };
    if (path.endsWith("/ready/")) json = { status: "ready" };
    if (path.endsWith("/organizations/"))
      json = { results: [{ id: "one", name: "Team", role: "manager" }] };
    if (path.endsWith("/draft-key/"))
      json = { user_id: user, key: btoa("a".repeat(32)) };
    return route.fulfill({ json });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Field mode" }).waitFor();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("majinexa-device");
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction("drafts", "readwrite");
    for (let i = 0; i < 99; i++)
      tx.objectStore("drafts").add({
        id: crypto.randomUUID(),
        scope: "manager/one",
      });
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
    });
    db.close();
  });
  const second = await context.newPage();
  await second.goto("/");
  const tabs = [page, second];
  await Promise.all(
    tabs.map(async (tab, index) => {
      await tab.getByRole("button", { name: "Field mode" }).click();
      await expect(tab.getByText(/99\/100/)).toBeVisible();
      for (const [name, value] of Object.entries({
        name: "Pump",
        code: "BH-" + index,
        operator: "Team",
        owner: "County",
        latitude: "0",
        longitude: "36",
      }))
        await tab.locator('input[name="' + name + '"]').fill(value);
    }),
  );
  await Promise.all(
    tabs.map((tab) =>
      tab.getByRole("button", { name: "Save on device" }).click(),
    ),
  );
  await Promise.all(
    tabs.map((tab) =>
      expect(tab.getByText(/Draft limit reached/)).toBeVisible(),
    ),
  );
  for (const tab of tabs) await expect(tab.getByText(/100\/100/)).toBeVisible();
  const saved = await Promise.all(
    tabs.map((tab) => tab.getByText(/Draft saved on this device/).isVisible()),
  );
  expect(saved.filter(Boolean)).toHaveLength(1);
  const loser = saved.indexOf(false);
  await expect(tabs[loser].locator('input[name="code"]')).toHaveValue(
    "BH-" + loser,
  );
  const fresh = await context.newPage();
  await fresh.goto("/");
  await fresh.getByRole("button", { name: "Field mode" }).click();
  await expect(fresh.getByText(/Draft limit reached/)).toBeVisible();
  user = "other";
  await fresh.reload();
  await fresh.getByRole("button", { name: "Field mode" }).click();
  await expect(fresh.getByText(/Pending drafts · 0\/100/)).toBeVisible();
});

test.describe("inspection timezone", () => {
  test.use({ timezoneId: "Africa/Nairobi" });
  test("prepared inspections survive offline reload and replay only for the original asset and account", async ({
    page,
    context,
  }) => {
    const id = "00000000-0000-4000-8000-000000000001";
    const base = "/api/v1/organizations/one/assets/";
    let user = "manager";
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
        return json({
          results: [{ id: "one", name: "Team", role: "manager" }],
        });
      if (path.endsWith("/draft-key/"))
        return json({ user_id: user, key: btoa("a".repeat(32)) });
      if (req.method() === "POST") {
        expect(path).toBe(base + id + "/inspections/");
        expect(req.headers()["x-draft-owner"]).toBe("manager");
        expect(req.postDataJSON()).toEqual({
          observed_at: "2025-02-01T09:30:00.000Z",
          condition: "poor",
          findings: "Damaged apron",
          flow_lpm: "0",
          evidence_ref: "LOG-42",
        });
        keys.push(req.headers()["idempotency-key"]);
        return keys.length === 1
          ? route.abort("failed")
          : route.fulfill({ status: 201, json: { id: 2 } });
      }
      if (path === base)
        return json({
          count: 1,
          results: [
            {
              id,
              code: "W-1",
              name: "West well",
              kind: "well",
              longitude: 36,
              latitude: 0,
              status: "working",
              owner: "County",
              operator: "Team",
            },
          ],
        });
      return json({ count: 0, results: [] });
    });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await button("Offline inspection · W-1").click();
    await expect(page.getByLabel("Physical condition")).toBeVisible();
    await context.setOffline(true);
    await expect(page.getByText("Offline", { exact: true })).toBeVisible();
    await page.getByLabel("Observed at").fill("2025-02-01T12:30");
    await page.getByLabel("Physical condition").selectOption("poor");
    await page.getByLabel("Findings").fill("   ");
    await button("Save on device").click();
    await expect(page.getByRole("alert")).toContainText("Check the condition");
    await page.getByLabel("Findings").fill("Damaged apron");
    await page.getByText(/Supporting evidence/).click();
    await page.getByLabel("Flow (L/min)").fill("0");
    await page.getByLabel("Record code").fill("LOG-42");
    await button("Save on device").click();
    await expect(page.getByText("Draft saved on this device.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("You’re offline")).toBeVisible();
    user = "other";
    await context.setOffline(false);
    await button("Review drafts").click();
    await expect(page.getByText(/No pending drafts/)).toBeVisible();
    user = "manager";
    await page.reload();
    await button("Review drafts").click();
    await expect(page.getByText(/Damaged apron/)).toBeVisible();
    await button("Kiswahili").click();
    await expect(page.getByText("Ukaguzi wa miundombinu · W-1")).toBeVisible();
    expect(keys).toHaveLength(0);
    await button("Tuma kwenye rejista").click();
    await expect(page.getByText(/Hakuna rasimu/)).toBeVisible();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^[a-f0-9-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
  });
});

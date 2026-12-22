import { expect, test, type Page } from "@playwright/test";

test("offline drafts survive reload and are isolated by account", async ({
  context,
  page,
}) => {
  const dashboard = page.getByRole("region", { name: "Uploads this review" });
  const counts = dashboard.locator("dd");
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
  await expect(counts).toHaveText(["1", "0", "0"]);
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(dashboard).toHaveCount(0);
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
  await expect(counts).toHaveText(["1", "0", "0"]);
  await expect(page.getByText("Stopped · check register")).toBeVisible();
  await expect(button("Edit draft")).toHaveCount(0);
  expect(keys).toHaveLength(1);
  await button("Send to register").click();
  await expect(page.getByText(/Could not complete/)).toBeVisible({
    timeout: 8000,
  });
  await expect(counts).toHaveText(["0", "1", "0"]);
  await button("Show drafts needing attention · 1").click();
  await expect(page.getByText("Private water point · W-02")).toBeVisible();
  await button("Show all drafts · 1").click();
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
  await expect(counts).toHaveText(["0", "0", "0"]);
  await expect(
    dashboard.getByText("Accepted · cleanup pending · 1"),
  ).toBeVisible();
  expect(keys).toHaveLength(7);
  await page.reload();
  await button("Review drafts").click();
  await expect(page.getByText(/Upload history uncertain/)).toBeVisible();
  await expect(button("Edit draft")).toHaveCount(0);
  await button("Send to register").click();
  await expect(page.getByText(/Draft could not be verified/)).toBeVisible();
  await expect(button("Send to register")).toHaveCount(0);
  await expect(counts).toHaveText(["0", "0", "1"]);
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
  const winner = tabs[saved.indexOf(true)];
  await winner.getByText("Finish collection").click();
  for (const tab of [fresh, winner]) {
    await tab.getByText("Review drafts").click();
    await tab.getByText("Edit draft").click();
  }
  await fresh.locator('input[name="name"]').fill("Changed");
  await fresh.getByText("Save changes").click();
  await expect(fresh.getByText(/Draft saved/)).toBeVisible();
  await winner.getByText("Save changes").click();
  await expect(winner.getByText(/Draft changed or removed/)).toBeVisible();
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

test("inspection rounds keep observations on the chosen assets across pages, offline switches and reload", async ({
  page,
  context,
}) => {
  const ids = [
    "00000000-0000-4000-8000-000000000001",
    "00000000-0000-4000-8000-000000000002",
  ];
  const base = "/api/v1/organizations/one/assets/";
  const incidentKeys: string[] = [];
  const uploads = new Map<string, string>();
  await page.route("**/api/v1/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const json = (data: object) => route.fulfill({ json: data });
    if (path.endsWith("/session/"))
      return route.fulfill({
        json: { user_id: "manager" },
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (path.endsWith("/ready/")) return json({ status: "ready" });
    if (path.endsWith("/organizations/"))
      return json({ results: [{ id: "one", name: "Team", role: "manager" }] });
    if (path.endsWith("/draft-key/"))
      return json({ user_id: "manager", key: btoa("a".repeat(32)) });
    if (req.method() === "POST") {
      if (path === base + ids[1] + "/incidents/") {
        expect(req.headers()["x-draft-owner"]).toBe("manager");
        expect(req.postDataJSON()).toEqual({
          category: "leak",
          findings: "Pipe burst nearby",
          pressure_kpa: "0",
          observed_at: expect.stringMatching(/Z$/),
        });
        incidentKeys.push(req.headers()["idempotency-key"]);
        if (incidentKeys.length === 1) return route.fulfill({ status: 403 });
        if (incidentKeys.length === 2) return route.abort("failed");
        uploads.set(path, incidentKeys[2]);
        return route.fulfill({ status: 201, json: { id: 3 } });
      }
      const i = ids.findIndex((id) => path === base + id + "/inspections/");
      expect(i).toBeGreaterThanOrEqual(0);
      expect(req.postDataJSON().findings).toBe(
        i === 0 ? "Updated visit" : "Visit 2",
      );
      expect(req.headers()["x-draft-owner"]).toBe("manager");
      uploads.set(path, req.headers()["idempotency-key"]);
      return route.fulfill({ status: 201, json: { id: i + 1 } });
    }
    if (path === base) {
      const n = Number(url.searchParams.get("page"));
      return json({
        count: 2,
        next: n === 1 ? "?page=2" : null,
        results: [
          {
            id: ids[n - 1],
            code: "W-" + n,
            name: "Well " + n,
            kind: "well",
            longitude: 36,
            latitude: 0,
            status: "working",
            owner: "County",
            operator: "Team",
          },
        ],
      });
    }
    return json({ count: 0, results: [] });
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByText(/Inspection round ·/).click();
  await button("Add to round · W-1").click();
  await expect(button("Add to round · W-1")).toBeDisabled();
  await button("Next").click();
  await button("Add to round · W-2").click();
  await button("Remove from round · W-2").click();
  await button("Add to round · W-2").click();
  await expect(page.getByText("Inspection round · 2/100")).toBeVisible();
  await button("Start offline round").click();
  const select = page.getByLabel("Asset to inspect");
  await expect(select).toHaveValue(ids[0]);
  await context.setOffline(true);
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();
  const fill = async (value: string) => {
    await page.getByLabel("Observed at").fill("2025-02-01T12:30");
    await page.getByLabel("Physical condition").selectOption("poor");
    await page.getByLabel("Findings").fill(value);
  };
  await fill("Visit 1");
  page.once("dialog", (dialog) => dialog.dismiss());
  await select.selectOption(ids[1]);
  await expect(select).toHaveValue(ids[0]);
  await expect(page.getByLabel("Findings")).toHaveValue("Visit 1");
  await button("Save on device").click();
  await expect(page.getByText(/Pending drafts · 1\/100/)).toBeVisible();
  await select.selectOption(ids[1]);
  await expect(page.getByLabel("Findings")).toHaveValue("");
  await fill("Discard this");
  page.once("dialog", (dialog) => dialog.accept());
  await select.selectOption(ids[0]);
  await expect(page.getByLabel("Findings")).toHaveValue("");
  await button("Kiswahili").click();
  await page.getByLabel("Kifaa cha kukagua").selectOption(ids[1]);
  await expect(page.getByRole("heading", { name: /W-2/ })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await button("English").click();
  await fill("Visit 2");
  await button("Save on device").click();
  await expect(page.getByText(/Pending drafts · 2\/100/)).toBeVisible();
  const kind = page.getByLabel("Record type");
  await kind.selectOption("incident");
  await expect(page.getByText(/does not notify anyone/)).toBeVisible();
  await page.getByLabel("Breakdown observed at").fill("2025-02-01T12:45");
  await page.getByLabel("Incident category").selectOption("leak");
  await page.getByLabel("Breakdown description").fill("Pipe burst");
  page.once("dialog", (dialog) => dialog.dismiss());
  await kind.selectOption("inspection");
  await expect(page.getByLabel("Breakdown description")).toHaveValue(
    "Pipe burst",
  );
  await page.getByText(/Supporting evidence/).click();
  await page.getByLabel("Pressure (kPa)").fill("0");
  await button("Save on device").click();
  await expect(page.getByText(/Pending drafts · 3\/100/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("You’re offline")).toBeVisible();
  await context.setOffline(false);
  await button("Review drafts").click();
  await expect(button("Send to register")).toHaveCount(3);
  const inspectionEdit = page
    .locator(".detail")
    .filter({ hasText: "Visit 1" })
    .getByText("Edit draft");
  await expect(inspectionEdit).toHaveAccessibleDescription(/W-1/);
  await inspectionEdit.press("Enter");
  await expect(
    page.getByRole("heading", { level: 1, name: /W-1/ }),
  ).toBeFocused();
  await expect(page.getByLabel("Observed at")).toHaveValue("2025-02-01T12:30");
  await context.setOffline(true);
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();
  await page.getByLabel("Findings").fill("Updated visit");
  await button("Save changes").click();
  await button("Finish collection").click();
  await context.setOffline(false);
  await button("Review drafts").click();
  await expect(page.getByText(/Updated visit/)).toBeVisible();
  await button("Kiswahili").click();
  const incidentEdit = page
    .locator(".detail")
    .filter({ hasText: "Pipe burst" })
    .getByText("Hariri rasimu");
  await expect(incidentEdit).toHaveAccessibleDescription(/W-2/);
  await incidentEdit.press("Enter");
  await expect(
    page.getByRole("heading", { level: 1, name: /W-2/ }),
  ).toBeFocused();
  await page.locator('textarea[name="findings"]').fill("Pipe burst nearby");
  await button("Hifadhi mabadiliko").click();
  await button("Maliza ukusanyaji").click();
  await button("Kagua rasimu").click();
  await expect(page.getByText(/Pipe burst nearby/)).toBeVisible();
  const sw = page.getByRole("region", { name: "Utumaji katika ukaguzi huu" });
  await expect(sw.locator("dd")).toHaveText(["3", "0", "0"]);
  for (const width of [1280, 768, 420, 320]) {
    await page.setViewportSize({ width, height: 720 });
    expect(await sw.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  }
  await expect(page.getByText("Ripoti za hitilafu · W-2")).toBeVisible();
  await expect(page.getByText(/Uvujaji au kupasuka/)).toBeVisible();
  await button("English").click();
  expect(uploads.size).toBe(0);
  await page
    .locator(".detail")
    .filter({ hasText: "Pipe burst" })
    .getByRole("button", { name: "Send to register" })
    .click();
  const totals = page
    .getByRole("region", { name: "Uploads this review" })
    .locator("dd");
  await expect(totals).toHaveText(["2", "1", "0"]);
  await button("Show drafts needing attention · 1").click();
  await expect(button("Send to register")).toHaveCount(1);
  await expect(page.getByText(/Pipe burst/)).toBeVisible();
  await button("Send to register").click();
  await expect(button("Send to register")).toHaveCount(2);
  await expect(totals).toHaveText(["2", "0", "1"]);
  expect(incidentKeys).toHaveLength(3);
  expect(new Set(incidentKeys).size).toBe(1);
  await button("Send to register").first().click();
  await expect(button("Send to register")).toHaveCount(1);
  await button("Send to register").click();
  await expect(page.getByText(/No pending drafts/)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Uploads this review" }).locator("dd"),
  ).toHaveText(["0", "0", "3"]);
  await button("Close drafts").click();
  await button("Review drafts").click();
  await expect(
    page.getByRole("region", { name: "Uploads this review" }).locator("dd"),
  ).toHaveText(["0", "0", "0"]);
  expect(new Set(uploads.values()).size).toBe(3);
});

async function prepareRegistrationBatch(page: Page) {
  const attempts: { code: string; key: string }[] = [];
  await page.route("**/api/v1/**", (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (data: object) => route.fulfill({ json: data });
    if (path.endsWith("/session/"))
      return route.fulfill({
        json: { user_id: "manager" },
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (path.endsWith("/ready/")) return json({ status: "ready" });
    if (path.endsWith("/organizations/"))
      return json({ results: [{ id: "one", name: "Team", role: "manager" }] });
    if (path.endsWith("/draft-key/"))
      return json({ user_id: "manager", key: btoa("a".repeat(32)) });
    if (req.method() === "POST") {
      attempts.push({
        code: req.postDataJSON().code,
        key: req.headers()["idempotency-key"],
      });
      return route.fulfill({
        status: [403, 400, 201, 201, 400, 201][attempts.length - 1] ?? 500,
        json: {},
      });
    }
    return json({ count: 0, results: [] });
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await button("Field mode").click();
  for (const code of ["BH-1", "BH-2", "BH-3"]) {
    for (const [name, value] of Object.entries({
      code,
      name: "Pump",
      operator: "Team",
      owner: "County",
      latitude: "0",
      longitude: "36",
    }))
      await page.locator('input[name="' + name + '"]').fill(value);
    await button("Save on device").click();
    await expect(page.locator('input[name="code"]')).toHaveValue("");
  }
  await button("Finish collection").click();
  await button("Review drafts").click();
  const boxes = page.getByRole("checkbox", { name: /Include in batch/ });
  await expect(boxes).toHaveCount(3);
  return { attempts, button, boxes };
}

test("missing local draft closes stale review before sending the batch", async ({
  page,
}) => {
  const { attempts, button, boxes } = await prepareRegistrationBatch(page);
  await boxes.first().check();
  await boxes.nth(1).check();
  // Both the queue and the primary key cursor use ascending operation IDs.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("majinexa-device");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("drafts", "readwrite");
          tx.onabort = () => reject(tx.error);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          const cursor = tx.objectStore("drafts").openCursor();
          cursor.onsuccess = () => cursor.result?.delete();
        };
      }),
  );
  await button("Send selected · 2").click();
  await expect(page.getByRole("alert")).toContainText(
    "Draft changed or removed",
  );
  await expect(boxes).toHaveCount(0);
  await expect(page.getByText(/Pump · BH-/)).toHaveCount(0);
  await button("Kiswahili").click();
  await expect(page.getByRole("alert")).toContainText(
    "Rasimu imebadilishwa au kufutwa",
  );
  await button("Kagua rasimu").click();
  await expect(
    page.getByRole("checkbox", { name: /Jumuisha kwenye kundi/ }),
  ).toHaveCount(2);
  await expect(button("Tuma zilizochaguliwa · 0")).toBeDisabled();
  expect(attempts).toHaveLength(0);
});

test("reviewed batches isolate validation errors and stop on denied access", async ({
  page,
}) => {
  const { attempts, button, boxes } = await prepareRegistrationBatch(page);
  await button("Edit draft").first().click();
  const name = page.locator('input[name="name"]').first();
  await name.fill("   ");
  await button("Save changes").click();
  await expect(page.getByText(/Names cannot be blank/)).toBeVisible();
  await button("Cancel").press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await button("Review drafts").click();
  await button("Edit draft").first().click();
  await expect(name).toHaveValue("Pump");
  await name.fill("Corrected pump");
  await button("Save changes").click();
  await button("Finish collection").click();
  await page.reload();
  await button("Review drafts").click();
  await expect(page.getByText(/Corrected pump/)).toBeVisible();
  await expect(button("Send selected · 0")).toBeDisabled();
  await boxes.first().check();
  await boxes.nth(1).check();
  await button("Send selected · 2").click();
  await expect(page.getByText(/Could not complete/)).toBeVisible();
  expect(attempts).toHaveLength(1);
  await expect(boxes.nth(1)).toBeChecked();
  await button("Show drafts needing attention · 1").click();
  await expect(button("Send selected · 0")).toBeDisabled();
  await button("Show all drafts · 3").click();
  await boxes.first().check();
  await boxes.nth(1).check();
  await button("Kiswahili").click();
  await button("Tuma zilizochaguliwa · 2").click();
  await expect(page.getByText(/Rasimu imekataliwa/)).toBeVisible();
  expect(attempts).toHaveLength(3);
  expect(attempts[1]).toEqual(attempts[0]);
  expect(attempts[2].key).not.toBe(attempts[0].key);
  await button("English").click();
  const totals = page
    .getByRole("region", { name: "Uploads this review" })
    .locator("dd");
  await expect(totals).toHaveText(["1", "1", "1"]);
  await button("Show drafts needing attention · 1").click();
  await button("Send to register").click();
  await expect(totals).toHaveText(["1", "0", "2"]);
  expect(attempts[3]).toEqual(attempts[0]);
  await expect(boxes).toHaveCount(1);
  await boxes.check();
  await button("Send selected · 1").click();
  await expect(page.getByText(/This draft was rejected/)).toBeVisible();
  await button("Edit draft").click();
  await page.locator('input[name="code"]').fill("FIXED");
  await button("Save changes").click();
  await button("Finish collection").click();
  await button("Review drafts").click();
  await boxes.check();
  await button("Send selected · 1").click();
  await expect(boxes).toHaveCount(0);
  expect(attempts[5]).toEqual({ code: "FIXED", key: attempts[4].key });
});

for (const sw of [false, true]) {
  test(`keyboard draft correction in ${sw ? "Kiswahili" : "English"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    const { button, attempts } = await prepareRegistrationBatch(page);
    await button("Close drafts").click();
    if (sw) await button("Kiswahili").click();
    const review = button(sw ? "Kagua rasimu" : "Review drafts");
    await review.press("Enter");
    await expect(
      page.getByRole("heading", {
        name: sw ? "Utumaji katika ukaguzi huu" : "Uploads this review",
      }),
    ).toBeFocused();
    const tab = async () => {
      if (
        process.env.ORCA_TEST_DISPLAY !== process.env.DISPLAY ||
        !process.env.ORCA_TEST_DISPLAY
      )
        return page.keyboard.press("Tab");
      // Orca tracks desktop keyboard events outside Chromium's input queue.
      const { execFileSync } = await import("node:child_process");
      execFileSync("xdotool", ["key", "Tab", "sleep", "1"]);
    };
    await tab();
    const choice = page.getByRole("checkbox", { name: /BH-/ }).first();
    await expect(choice).toBeFocused();
    await tab();
    const edit = button(sw ? "Hariri rasimu" : "Edit draft").first();
    await expect(edit).toBeFocused();
    for (const action of [
      edit,
      button(sw ? "Tuma kwenye rejista" : "Send to register").first(),
      button(sw ? "Futa" : "Discard").first(),
    ]) {
      await expect(action).toHaveAccessibleDescription(/Pump · BH-/);
    }
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { level: 1, name: /BH-/ }),
    ).toBeFocused();
    await tab();
    const name = page.getByRole("textbox", {
      name: sw ? "Jina la kifaa" : "Asset name",
    });
    await expect(name).toBeFocused();
    for (const invalid of ["   ", " "]) {
      await name.fill(invalid);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("alert")).toBeFocused();
      await tab();
      await expect(name).toBeFocused();
    }
    await name.fill("Pump corrected");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
    await page.keyboard.press("Enter");
    const finish = button(sw ? "Maliza ukusanyaji" : "Finish collection");
    await expect(finish).toBeFocused();
    await expect(finish).toHaveAccessibleDescription(
      sw
        ? "Rasimu imehifadhiwa kwenye kifaa hiki."
        : "Draft saved on this device.",
    );
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await expect(review).toBeVisible();
    expect(attempts).toHaveLength(0);
  });
}

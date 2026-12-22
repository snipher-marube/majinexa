import { expect, test, type Page } from "@playwright/test";

async function register(page: Page, role = "viewer") {
  await page.route("**/api/v1/**", (route) => {
    const url = new URL(route.request().url());
    const send = (json: object) => route.fulfill({ json });
    if (url.pathname.endsWith("/ready/")) return send({ status: "ready" });
    if (url.pathname.endsWith("/session/")) return send({ user_id: "demo" });
    if (url.pathname.endsWith("/organizations/"))
      return send({
        results: [{ id: "team", name: "Field team", role }],
      });
    if (url.pathname.endsWith("/incidents/"))
      return send({
        results: [
          {
            id: 7,
            category: "leak",
            findings: "Leaking pipe",
            status: "reported",
            revision: 0,
            recorded_at: "2025-01-01T00:00:00Z",
            observed_at: "2025-01-01T00:00:00Z",
          },
        ],
        next: null,
      });
    if (url.pathname.endsWith("/repairs/"))
      return send({ results: [], next: null });
    if (url.pathname.endsWith("/work-orders/"))
      return send({
        results: [
          {
            id: 1,
            priority: "routine",
            instructions: "Inspect pump",
            created_at: "2025-01-01T00:00:00Z",
            incident_id: 7,
            repair_status: "requested",
            repair_revision: 0,
            assignment: "mine",
            assignment_revision: 1,
          },
        ],
        next: null,
      });
    if (url.pathname.endsWith("/history/")) return send({ results: [] });
    const empty = url.searchParams.get("bbox") === "1,1,2,2";
    const assets = [
      {
        id: "id1",
        name: "West well",
        code: "W-1",
        kind: "well",
        longitude: 36.8,
        latitude: -1.3,
        status: "working",
        owner: "County",
        operator: "Team",
      },
      {
        id: "id2",
        name: "North spring",
        code: "S-2",
        kind: "spring",
        longitude: 36.82,
        latitude: -1.29,
        status: "limited",
        owner: "County",
        operator: "Team",
      },
    ];
    const status = url.searchParams.get("status");
    const incident = url.searchParams.get("incident_status");
    const reported = !empty && (!status || status === "limited") ? 1 : 0;
    const repair = url.searchParams.get("repair_status");
    const results = empty
      ? []
      : assets.filter(
          (a) =>
            (!status || a.status === status) &&
            (!repair || (repair === "requested" && a.id === "id2")) &&
            (!incident || (incident === "reported" && a.id === "id2")),
        );
    return send({
      results,
      count: results.length,
      repair_counts: {
        requested: incident && incident !== "reported" ? 0 : reported,
        in_progress: 0,
        blocked: 0,
        completed: 0,
      },
      mean_completion_seconds: null,
      incident_counts: { reported, in_progress: 0, resolved: 0 },
      status_counts: {
        working: empty ? 0 : 1,
        limited: empty ? 0 : 1,
        down: 0,
        unknown: 0,
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /West well W-1/ }),
  ).toBeVisible();
}

test("viewer can search by coordinates without loading a map", async ({
  page,
}) => {
  await register(page);
  await page.getByRole("button", { name: "Filter by coordinates" }).click();
  await page.locator('input[name="bbox"]').fill("1,1,2,2");
  await page.getByText("Apply area").click();
  await expect(page.getByText("No assets in this area")).toBeVisible();
  await page.getByText("Clear area").click();
  await expect(
    page.getByRole("button", { name: /West well W-1/ }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("interactive markers open the corresponding record", async ({ page }) => {
  await register(page);
  await page.getByText("Show map").click();
  const marker = page.locator(".map-code").filter({ hasText: "W-1" });
  await expect(marker).toBeVisible();
  await expect(page.locator(".map-grid .lon").first()).toBeVisible();
  await marker.click();
  await expect(page.getByText("Status history")).toBeVisible();
  const request = page.waitForRequest((r) =>
    new URL(r.url()).searchParams.has("bbox"),
  );
  await page.getByText("Search this area").click();
  const bounds = new URL((await request).url()).searchParams
    .get("bbox")!
    .split(",")
    .map(Number);
  expect(bounds[0]).toBeLessThan(36.8);
  expect(bounds[2]).toBeGreaterThan(36.82);
  await page.getByText("Kiswahili").click();
  await expect(page.getByText("Ficha ramani")).toBeVisible();
  for (const width of [1280, 768, 420]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("without WebGL, the list and coordinates remain accessible", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...args: unknown[]) {
        if (kind.includes("webgl")) return null;
        return Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  await register(page);
  await page.getByText("Show map").click();
  await expect(page.getByText(/Map unavailable/)).toBeVisible();
  await page.getByRole("button", { name: /West well W-1/ }).click();
  await expect(page.getByText("-1.3, 36.8")).toBeVisible();
});

test("viewer shortcuts open the selected asset without manager actions", async ({
  page,
}) => {
  await register(page);
  await page.getByLabel("Choose an asset on this page").selectOption("id2");
  const request = page.waitForRequest((r) =>
    r.url().includes("/id2/work-orders/"),
  );
  await page.getByRole("button", { name: "Work orders" }).click();
  await request;
  await expect(page.getByText("Assigned to you")).toBeVisible();
  await expect(page.locator(".assignment")).toHaveCount(0);
  await page.getByText("Repair history · Requested").click();
  await expect(page.locator(".repair-progress p")).toContainText("Requested");
  await page.getByText("Breakdown report #7").click();
  await expect(page.getByText("Leaking pipe")).toBeVisible();
  await expect(page.getByText("Plan work for this report")).toHaveCount(0);
  await page.getByText("View linked work orders").click();
  await expect(page.getByText("Inspect pump")).toBeVisible();
  await page.getByText("Show all work orders").click();
  await expect(page.getByLabel("Repair note")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Create work order" }),
  ).toHaveCount(0);
});

test("return to the open asset without losing the work panel", async ({
  page,
}) => {
  await register(page);
  await page.locator("#asset-id2").click();
  await page.locator(".work-orders > summary").click();
  for (const width of [320, 420, 768, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(page.getByText("Inspect pump")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  const back = page.getByRole("button", { name: /Back to asset · S-2/ });
  await back.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#asset-id2")).toBeFocused();
  await expect(page.getByText("Inspect pump")).toBeVisible();
  await page.getByText("Kiswahili").click();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(
    page.getByRole("button", { name: /Rudi kwenye kituo · S-2/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("service indicators link to the filtered map, register and work orders", async ({
  page,
}) => {
  await register(page);
  const summary = page.getByRole("region", { name: /Service status/ });
  const limited = summary.getByRole("button", { name: /Limited service/ });
  await expect(limited).toContainText("50%");
  await limited.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".record")).toHaveCount(1);
  await expect(limited).toBeFocused();
  await expect(limited).toHaveAttribute("aria-pressed", "true");
  await expect(summary.getByText(/All statuses/)).toContainText("2");
  await page.getByText("Show map").click();
  await expect(page.locator(".map-code")).toHaveText("S-2");
  await page.getByRole("button", { name: "Work orders" }).click();
  await expect(page.getByText("Inspect pump")).toBeVisible();
  await summary.getByText("Unknown").click();
  await expect(page.getByText(/No matching assets/)).toBeVisible();
  await page.getByText("Kiswahili").click();
  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole("button", { name: /Hali zote/ }).click();
  await expect(page.locator(".record")).toHaveCount(2);
  await expect(page.getByText("Hali ya huduma · Field team")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("incident counts link to matching reports and work, with separate service filters", async ({
  page,
}) => {
  await register(page);
  const dashboard = page.getByRole("region", { name: /Incident reports/ });
  await dashboard.getByRole("button", { name: "Reported 1" }).click();
  await expect(page.locator(".record")).toHaveCount(1);
  const match = page.waitForRequest((r) =>
    r.url().includes("/id2/incidents/?page=1&incident_status=reported"),
  );
  await page.locator("#asset-id2").click();
  await match;
  await expect(page.getByText("Leaking pipe")).toBeVisible();
  await page.getByText("View linked work orders").click();
  await expect(page.getByText("Inspect pump")).toBeVisible();
  await dashboard.getByRole("button", { name: "Resolved 0" }).click();
  await expect(page.getByText("No matching assets · Resolved")).toBeVisible();
  await dashboard.getByText("Any incident status").click();
  await expect(page.locator(".record")).toHaveCount(2);
  await page.locator(".functionality").getByText("Operational").click();
  await expect(
    dashboard.getByRole("button", { name: "Reported 0" }),
  ).toBeVisible();
  await page.getByText("Kiswahili").click();
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(
    page.getByRole("button", { name: "Imeripotiwa 0" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("maintenance drill-down preserves incident scope and opens repair history", async ({
  page,
}) => {
  await register(page);
  const dashboard = page.getByRole("region", { name: /Maintenance/ });
  await page.getByRole("button", { name: "Reported 1" }).click();
  await dashboard.getByRole("button", { name: "Requested 1" }).click();
  const request = page.waitForRequest((r) =>
    r
      .url()
      .includes(
        "/id2/work-orders/?page=1&repair_status=requested&incident_status=reported",
      ),
  );
  await page.locator("#asset-id2").click();
  await request;
  await page.getByText("Repair history · Requested").click();
  await expect(page.getByLabel("Repair note")).toHaveCount(0);
  await page.getByText("Show all work orders").click();
  await dashboard.getByRole("button", { name: "Blocked 0" }).click();
  await expect(page.getByText("No matching assets · Blocked")).toBeVisible();
  await dashboard.getByText("All repair states").click();
  await expect(page.locator(".record")).toHaveCount(1);
  await page.getByText("Any incident status").click();
  await expect(page.locator(".record")).toHaveCount(2);
});

test("viewer compares service counts without import controls", async ({
  page,
}) => {
  await register(page);
  await page.route("**/assets/boundaries/?page=1", (route) =>
    route.fulfill({
      json: {
        results: [
          {
            unit_id: "north",
            name: "North",
            code: "N",
            level: "District",
            source: "Test",
            status_counts: { working: 1, limited: 2, down: 3, unknown: 4 },
          },
        ],
        next: null,
      },
    }),
  );
  await page.getByRole("button", { name: "Compare areas" }).click();
  await expect(page.locator(".area-summary b")).toHaveText([
    "10",
    "1",
    "2",
    "3",
    "4",
  ]);
  await expect(page.locator(".asset-export")).toHaveCount(0);
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await page.getByText("Kiswahili").click();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(page.locator(".area-summary")).toContainText("Haijulikani");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("viewer can print only the selected period and return to the register", async ({
  page,
}) => {
  await register(page);
  await page.route("**/assets/report/**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(Object.fromEntries(params)).toEqual({
      start: "2025-02-01",
      end: "2025-02-28",
    });
    return route.fulfill({
      json: {
        start: "2025-02-01",
        end: "2025-02-28",
        organization: "Field team",
        area: null,
        generated_at: "2025-03-01T12:00:00Z",
        inspections: 1,
        incidents: 0,
        resolved: 0,
        orders: 0,
        completed: 0,
      },
    });
  });
  const open = page.getByRole("button", { name: "Institutional report" });
  await open.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("From").fill("2025-02-01");
  await dialog.getByLabel("Through").fill("2025-02-28");
  await dialog.getByText("Generate report").click();
  await expect(dialog.locator("article")).toBeFocused();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#root")).toBeHidden();
  await expect(dialog.locator("form")).toBeHidden();
  await expect(
    dialog.getByText("Field team · Entire organization"),
  ).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await dialog.getByLabel("From").fill("2025-02-02");
  await expect(dialog.getByText("Print report")).toHaveCount(0);
  await dialog.getByText("Close").click();
  await expect(open).toBeFocused();
});

for (const sw of [false, true]) {
  test(`keyboard follows linked field records in ${sw ? "Kiswahili" : "English"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await register(page);
    if (sw) await page.getByText("Kiswahili").click();
    const orders = sw ? "Maagizo ya kazi" : "Work orders";
    const source = sw ? "Ripoti ya hitilafu #7" : "Breakdown report #7";
    const all = sw ? "Onyesha hitilafu zote" : "Show all breakdowns";
    const related = sw
      ? "Angalia maagizo ya kazi yanayohusiana"
      : "View linked work orders";
    await page
      .getByLabel(
        sw ? "Chagua kifaa kwenye ukurasa huu" : "Choose an asset on this page",
      )
      .selectOption("id2");
    await page
      .getByRole("button", { name: orders, exact: true })
      .press("Enter");
    await expect(page.locator(".work-orders > summary")).toBeFocused();
    await expect(page.getByText("Inspect pump")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: source })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: all })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator(".incidents > summary")).toBeFocused();
    await expect(page.getByText("Leaking pipe")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.locator(".incidents li summary")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: related })).toBeFocused();
    await page.keyboard.press("Enter");
    const results = page.getByRole("region", { name: orders, exact: true });
    await expect(results).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", {
        name: sw ? "Onyesha maagizo yote ya kazi" : "Show all work orders",
      }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(results).toBeFocused();
    await expect(results.getByText("Inspect pump")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  });
}

test("responsive register and popovers", async ({ page }) => {
  await register(page, "manager");
  for (const sw of [false, true]) {
    if (sw) await page.getByRole("button", { name: "Kiswahili" }).click();
    const coordinates = page.getByRole("button", {
      name: sw ? "Chuja kwa viwianishi" : "Filter by coordinates",
    });
    const download = page.getByRole("button", {
      name: sw ? "Pakua vifaa" : "Export assets",
      exact: true,
    });
    const docs = page.getByRole("button", {
      name: sw ? "Nyaraka za API" : "API documentation",
    });
    for (const width of [
      280, 320, 390, 680, 760, 761, 768, 1024, 1280, 1366, 1920, 2560,
    ]) {
      const height = width === 680 ? 340 : width === 761 ? 650 : 850;
      await page.setViewportSize({ width, height });
      const rect = await page.locator("main").boundingBox();
      expect(rect!.width).toBeGreaterThanOrEqual(width - 40);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      for (const trigger of [coordinates, download, docs]) {
        await trigger.scrollIntoViewIfNeeded();
        await trigger.press("Enter");
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAccessibleName(
          (await trigger.innerText()).trim(),
        );
        await expect(dialog.locator("input,a").first()).toBeFocused();
        const box = await dialog.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y + box!.height).toBeLessThanOrEqual(height);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        expect(
          await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
        if (width === 390)
          await dialog
            .getByRole("button", { name: sw ? "Funga" : "Close", exact: true })
            .click();
        else await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      }
    }
  }
});

test("an open coordinate filter follows resize and dismisses on outside click", async ({
  page,
}) => {
  await register(page);
  const trigger = page.getByRole("button", { name: "Filter by coordinates" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Filter by coordinates" });
  await dialog.getByRole("textbox").fill("34,-4,42,5");
  await page.setViewportSize({ width: 360, height: 640 });
  await expect(dialog).toBeInViewport({ ratio: 0.99 });
  await expect(dialog.getByRole("textbox")).toHaveValue("34,-4,42,5");
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Clear area" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Export assets" })).toHaveCount(
    0,
  );
});

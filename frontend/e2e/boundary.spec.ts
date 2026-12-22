import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("manager imports, filters, maps and downloads a boundary", async ({
  page,
}) => {
  const unit = {
    unit_id: "north",
    code: "N",
    name: "North",
    source: "Test survey",
    level: "District",
  };
  const collection = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: unit,
        geometry: {
          type: "MultiPolygon",
          coordinates: [
            [
              [
                [36, -2],
                [37, -2],
                [37, -1],
                [36, -1],
                [36, -2],
              ],
            ],
          ],
        },
      },
    ],
  };
  let added = false;
  await page.route("**/api/v1/**", (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    const send = (json: object) => route.fulfill({ json });
    if (path.endsWith("/session/"))
      return route.fulfill({
        json: { user_id: "manager" },
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (path.endsWith("/ready/")) return send({ status: "ready" });
    if (path.endsWith("/organizations/"))
      return send({
        results: [{ id: "team", role: "manager", name: "Water" }],
      });
    if (path.endsWith("/boundaries/")) {
      if (req.method() === "POST") {
        expect(req.headers()["x-csrftoken"]).toBe("test");
        expect(req.postDataJSON()).toEqual(collection);
        added = true;
        return route.fulfill({ status: 201 });
      }
      return send({
        results: added
          ? [
              {
                ...unit,
                status_counts: { working: 0, limited: 0, down: 0, unknown: 0 },
              },
            ]
          : [],
      });
    }
    if (path.includes("/export/")) {
      const ext = path.split("/").at(-2);
      expect(Object.fromEntries(url.searchParams)).toEqual({
        unit: "north",
        status: "working",
      });
      return route.fulfill({
        headers: {
          "Content-Disposition":
            'attachment; filename="majinexa-assets.' + ext + '"',
        },
        contentType: ext === "csv" ? "text/csv" : "application/geo+json",
        body: ext === "csv" ? "id,code" : "{}",
      });
    }
    if (path.endsWith("/north/")) return send(collection);
    return send({
      publication_id: "approved",
      count: 0,
      results: [],
      status_counts: { working: 0, limited: 0, down: 0, unknown: 0 },
    });
  });
  await page.goto("/");
  await page.getByText("Compare areas").click();
  await expect(
    page.getByText(/No boundaries have been imported/),
  ).toBeVisible();
  await page.getByLabel("GeoJSON", { exact: true }).setInputFiles({
    name: "north.geojson",
    mimeType: "application/geo+json",
    buffer: Buffer.from(JSON.stringify(collection)),
  });
  await page.getByText("Import boundaries", { exact: true }).click();
  await expect(page.getByText("Boundaries imported.")).toBeVisible();
  const filtered = page.waitForRequest(
    (r) => new URL(r.url()).searchParams.get("unit") === "north",
  );
  await page.getByLabel("Select boundary").selectOption("north");
  await filtered;
  await expect(page.getByText("No assets in this area")).toBeVisible();
  await page.getByText("Show map").click();
  await expect(page.locator(".map-center")).toContainText("36.500");
  const download = page.waitForEvent("download");
  await page.getByText("Download GeoJSON").click();
  expect((await download).suggestedFilename()).toBe("N.geojson");
  expect(
    JSON.parse(await readFile(await (await download).path(), "utf8")),
  ).toEqual(collection);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText("Kiswahili").click();
  await expect(page.getByText("Mipaka ya kiutawala")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Maeneo yote" }).click();
  await expect(page.getByText("Pakua GeoJSON")).toHaveCount(0);
  await page.locator(".functionality").getByText("Inafanya kazi").click();
  await page.getByText("Linganisha maeneo").click();
  const row = page.locator(".area-summary button");
  await expect(row).toContainText("North");
  await expect(row.locator("b")).toHaveText(["0", "0", "0", "0", "0"]);
  const selection = page.waitForRequest(
    (r) =>
      new URL(r.url()).searchParams.get("unit") === "north" &&
      !new URL(r.url()).searchParams.has("status"),
  );
  await row.focus();
  await page.keyboard.press("Enter");
  await selection;
  await expect(page.locator("#functionality-title")).toHaveText(
    "Hali ya huduma · North",
  );
  await expect(page.locator("#functionality-title")).toBeFocused();
  await page.locator(".functionality").getByText("Inafanya kazi").click();
  await page.getByRole("button", { name: "Pakua vifaa", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Muhtasari ulioidhinishwa · JSON" }),
  ).toHaveAttribute("href", /\/assets\/publications\/approved\/$/);
  await expect(
    page.getByRole("link", { name: "Rekodi za taasisi · ZIP" }),
  ).toHaveAttribute("href", /\/assets\/portable\/$/);
  for (const ext of ["CSV", "GeoJSON"]) {
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: new RegExp(ext) }).click();
    expect((await download).suggestedFilename()).toBe(
      "majinexa-assets." + ext.toLowerCase(),
    );
  }
  await page.getByRole("button", { name: "Ripoti ya taasisi" }).click();
  const report = page.getByRole("dialog");
  await expect(report.getByLabel("Eneo")).toHaveValue("north");
  await page.route("**/assets/report/**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get("unit")).toBe("north");
    return route.fulfill({
      json: {
        organization: "Water",
        area: "N · North",
        start: params.get("start"),
        end: params.get("end"),
        generated_at: "2026-01-01T12:00:00Z",
        inspections: 3,
        incidents: 2,
        resolved: 1,
        orders: 1,
        completed: 0,
      },
    });
  });
  await report.getByText("Tengeneza ripoti").click();
  await expect(report.getByText("Water · N · North")).toBeVisible();
  await expect(report.locator("dd")).toHaveText(["3", "2", "1", "1", "0"]);
  expect(await report.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await report.getByLabel("Eneo").selectOption("");
  await expect(report.locator("article")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(report).not.toBeVisible();
});

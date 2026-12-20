import { expect, test } from "@playwright/test";

test("mobile registration and status history in both languages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const asset = {
    id: "test",
    updated_at: "2026-12-20T00:00:00Z",
    code: "BH-01",
    name: "East borehole",
    operator: "Operator A",
    owner: "Owner A",
    kind: "borehole",
    status: "unknown",
    latitude: -1.2,
    longitude: 36.8,
  };
  let created = false;
  let operation = "";
  await page.route("**/api/v1/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (json: object) => route.fulfill({ json });
    if (path.endsWith("/session/"))
      return route.fulfill({
        json: { user_id: "demo" },
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (path.endsWith("/ready/")) return send({ status: "ready" });
    if (path.endsWith("/organizations/"))
      return send({
        results: [{ id: "org", role: "manager", name: "Field group" }],
      });
    if (path.endsWith("/memberships/")) return send({ results: [] });
    if (path.endsWith("/history/"))
      return send({
        results: [{ created_at: "2026-12-20T00:00:00Z", status: asset.status }],
      });
    if (request.method() === "GET")
      return send({ count: created ? 1 : 0, results: created ? [asset] : [] });
    expect(request.headers()["x-csrftoken"]).toBe("test");
    if (request.method() === "POST") {
      const key = request.headers()["idempotency-key"];
      expect(key).toMatch(/^[a-f0-9-]{36}$/);
      if (!operation) {
        operation = key;
        return route.abort("failed");
      }
      expect(key).toBe(operation);
      expect(request.postData()).toContain("BH-01");
      created = true;
    }
    if (request.method() === "PATCH") {
      expect(request.headers()["idempotency-key"]).not.toBe(operation);
      expect(request.postData()).toContain("working");
      expect(request.postData()).toContain(asset.updated_at);
      if (asset.status === "unknown") {
        asset.status = "limited";
        asset.updated_at = "2026-12-20T01:00:00Z";
        return route.fulfill({ status: 409, json: {} });
      }
      asset.status = "working";
    }
    return send(asset);
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Register asset/ }).click();
  for (const [name, value] of Object.entries(asset)) {
    if (
      ["name", "operator", "owner", "code", "latitude", "longitude"].includes(
        name,
      )
    )
      await page.locator('input[name="' + name + '"]').fill(String(value));
  }
  await page
    .getByRole("button", { name: "Register asset", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page
    .getByRole("button", { name: "Register asset", exact: true })
    .click();
  const row = page.getByRole("button", { name: /East borehole/ });
  await row.click();
  await expect(page.getByText("Status history")).toBeVisible();
  await page.locator('select[name="status"]').selectOption("working");
  await page.getByText("Save status").click();
  await expect(page.getByRole("alert")).toContainText("This asset changed");
  await expect(row).toContainText("Limited service");
  await row.click();
  await expect(page.locator('select[name="status"]')).toHaveValue("limited");
  await page.locator('select[name="status"]').selectOption("working");
  await page.getByText("Save status").click();
  await expect(row).toContainText("Operational");
  await page.getByText("Kiswahili").click();
  await expect(row).toContainText("Inafanya kazi");
  for (const width of [390, 420, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

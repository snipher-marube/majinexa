import { test, expect } from "@playwright/test";
test("switch language while connected", async ({ page }) => {
  await page.route("**/api/v1/session/", (route) =>
    route.fulfill({ status: 403 }),
  );
  await page.route("**/api/v1/ready/", (route) =>
    route.fulfill({ json: { status: "ready" } }),
  );
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Service available");
  await page.getByText("Kiswahili").click();
  await expect(page.getByRole("status")).toHaveText("Huduma inapatikana");
});

test("institutional sign-in and logout", async ({ page }) => {
  let active = false;
  await page.route("**/api/v1/organizations/**", (route) =>
    route.fulfill({ json: { results: [] } }),
  );
  await page.route("**/api/v1/ready/", (route) =>
    route.fulfill({ json: { status: "ready" } }),
  );
  await page.route("**/api/v1/session/**", (route) => {
    const req = route.request();
    if (req.url().endsWith("csrf/"))
      return route.fulfill({
        status: 204,
        headers: { "Set-Cookie": "csrftoken=test; Path=/" },
      });
    if (req.method() !== "GET") {
      expect(req.headers()["x-csrftoken"]).toBe("test");
      active = req.method() === "POST";
      return route.fulfill({ status: 204 });
    }
    return active
      ? route.fulfill({ json: { user_id: "demo" } })
      : route.fulfill({ status: 403 });
  });
  await page.goto("/?next=https://example.org");
  await page.getByLabel("Username").fill("demo");
  await page.getByLabel("Password").fill("fake");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Signed in", { exact: true })).toBeFocused();
  await page.getByRole("button", { name: "API documentation" }).click();
  for (const [name, href] of [
    ["Swagger UI", "/api/docs/"],
    ["ReDoc", "/api/redoc/"],
    ["Download OpenAPI (YAML)", "/api/schema/"],
    ["Download OpenAPI (JSON)", "/api/schema/?format=json"],
  ]) {
    await expect(page.getByRole("link", { name })).toHaveAttribute(
      "href",
      href,
    );
  }
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("button", { name: "API documentation" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Username")).toBeFocused();
});

test("manager grants, changes and revokes another account", async ({
  page,
}) => {
  const me = { id: 1, user_id: "lead", role: "manager" };
  let members = [me];
  await page.route("**/api/v1/ready/", (r) =>
    r.fulfill({ json: { status: "ready" } }),
  );
  await page.route("**/api/v1/session/", (r) =>
    r.fulfill({
      json: { user_id: "lead" },
      headers: { "Set-Cookie": "csrftoken=test; Path=/" },
    }),
  );
  await page.route("**/api/v1/organizations/**", (r) => {
    const req = r.request();
    if (req.url().includes("/assets/"))
      return r.fulfill({ json: { results: [], count: 0 } });
    if (!req.url().includes("memberships"))
      return r.fulfill({
        json: { results: [{ id: "org", name: "Demo", role: "manager" }] },
      });
    if (req.method() === "GET")
      return r.fulfill({ json: { results: members } });
    expect(req.headers()["x-csrftoken"]).toBe("test");
    if (req.method() === "POST") members.push({ id: 2, ...req.postDataJSON() });
    if (req.method() === "PATCH")
      members[1] = { ...members[1], ...req.postDataJSON(), id: 3 };
    if (req.method() === "DELETE") {
      expect(req.url()).toContain("memberships/3/");
      members = [me];
    }
    return r.fulfill({ status: 204 });
  });
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/");
  await page.getByText("Members", { exact: true }).first().click();
  await page.getByLabel("Existing account ID").fill("peer");
  await expect(page.getByText("Revoke access")).toHaveCount(0);
  await page.getByText("Grant access").click();
  await page.getByText("Change role to Manager").click();
  await expect(page.getByText("Change role to Viewer")).toBeVisible();
  await page.getByText("Revoke access").click();
  await expect(page.getByText("peer")).toHaveCount(0);
  await page.getByText("Kiswahili").click();
  await expect(page.getByText("Wanachama", { exact: true })).toBeVisible();
});

test("Vite preserves the browser origin for Django login", async ({ page }) => {
  test.skip(
    !process.env.TEST_DJANGO_PROXY,
    "Requires a migrated Django database",
  );
  await page.goto("/");
  await page.getByLabel("Username").fill("nonexistent-proxy-test-account");
  await page.getByLabel("Password").fill("invalid");
  const login = page.waitForResponse((r) =>
    r.url().endsWith("/api/v1/session/login/"),
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const response = await login;
  expect(response.status()).toBe(403);
  // A CSRF failure returns HTML before the credentials reach the login view.
  expect(response.headers()["content-type"]).toContain("application/json");
  await expect(page.getByRole("alert")).toHaveText(
    "Check your username and password.",
  );
});

test("private activity opens on request and switches language", async ({
  page,
}) => {
  await page.route("**/api/v1/ready/", (r) =>
    r.fulfill({ json: { status: "ready" } }),
  );
  await page.route("**/api/v1/session/", (r) =>
    r.fulfill({ json: { user_id: "demo" } }),
  );
  await page.route("**/api/v1/organizations/**", (r) =>
    r.fulfill({ json: { results: [] } }),
  );
  await page.route("**/api/v1/session/activity/**", (r) =>
    r.fulfill({
      json: {
        results: [{ action: "recovery", created_at: "2026-12-20T15:00:00Z" }],
        next: null,
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Account activity" }).click();
  await expect(page.getByText("Operator reset your password")).toBeVisible();
  await page.getByText("Kiswahili").click();
  await expect(
    page.getByText("Msimamizi alibadilisha nenosiri lako"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Shughuli za akaunti" }).click();
  await expect(
    page.getByText("Msimamizi alibadilisha nenosiri lako"),
  ).toHaveCount(0);
});

test("sign-in returns to the requested API viewer", async ({ page }) => {
  await page.route("**/api/v1/session/", (route) =>
    route.fulfill({ status: 403 }),
  );
  await page.route("**/api/v1/ready/", (route) =>
    route.fulfill({ json: { status: "ready" } }),
  );
  await page.route("**/api/v1/session/csrf/", (route) =>
    route.fulfill({
      status: 204,
      headers: { "Set-Cookie": "csrftoken=test; Path=/" },
    }),
  );
  await page.route("**/api/v1/session/login/", (route) =>
    route.fulfill({ status: 204 }),
  );
  await page.route(
    (url) => url.pathname === "/api/docs/",
    (route) => route.fulfill({ body: "Swagger UI" }),
  );
  await page.goto("/?next=/api/docs/");
  await page.getByLabel("Username").fill("demo");
  await page.getByLabel("Password").fill("test");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/api/docs/");
});

test("keyboard access and focus at 320 pixels in both languages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route("**/api/v1/session/", (r) => r.fulfill({ status: 403 }));
  await page.route("**/api/v1/ready/", (r) =>
    r.fulfill({ json: { status: "ready" } }),
  );
  await page.goto("/");
  await expect(page.getByLabel("Username")).toBeVisible();
  const tab = () => page.keyboard.press("Tab");
  const enter = () => page.keyboard.press("Enter");
  const fits = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    );
  expect(await fits()).toBe(true);
  await tab();
  await expect(
    page.getByRole("link", { name: "Skip to main content" }),
  ).toBeFocused();
  await tab();
  await expect(page.getByRole("button", { name: "Kiswahili" })).toBeFocused();
  await enter();
  await expect(page.locator("html")).toHaveAttribute("lang", "sw");
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute(
    "lang",
    "en",
  );
  await page.keyboard.press("Shift+Tab");
  await expect(
    page.getByRole("link", { name: "Ruka hadi maudhui makuu" }),
  ).toBeFocused();
  await enter();
  await expect(page.getByRole("main")).toBeFocused();
  for (const label of ["Jina la mtumiaji", "Nenosiri"]) {
    await tab();
    await expect(page.getByLabel(label)).toBeFocused();
  }
  await tab();
  await expect(page.getByRole("button", { name: "Ingia" })).toBeFocused();
  await tab();
  await enter();
  await expect(page.getByRole("status")).toHaveText("Huduma inapatikana");
  await expect(page.getByRole("button", { name: "Kagua tena" })).toBeFocused();
  expect(await fits()).toBe(true);
});

test("responsive entry", async ({ page }) => {
  await page.route("**/api/v1/session/", (r) => r.fulfill({ status: 403 }));
  await page.route("**/api/v1/ready/", (r) =>
    r.fulfill({ json: { status: "ready" } }),
  );
  await page.goto("/");
  await expect(page.getByLabel("Username")).toBeVisible();
  for (const sw of [false, true]) {
    if (sw) await page.getByRole("button", { name: "Kiswahili" }).click();
    for (const width of [280, 320, 390, 760, 761, 768, 1440, 2560]) {
      await page.setViewportSize({ width, height: 800 });
      const entry = await page.locator(".entry").boundingBox();
      expect(entry!.width).toBeGreaterThanOrEqual(width - 40);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await expect(
        page.getByRole("button", {
          name: sw ? "Ingia" : "Sign in",
          exact: true,
        }),
      ).toBeVisible();
    }
  }
});

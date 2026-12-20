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
  await page.goto("/");
  await page.getByLabel("Username").fill("demo");
  await page.getByLabel("Password").fill("fake");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Username")).toBeVisible();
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
  await page.getByLabel("Existing account ID").fill("peer");
  await expect(page.getByText("Revoke access")).toHaveCount(0);
  await page.getByText("Grant access").click();
  await page.getByText("Change role to Manager").click();
  await expect(page.getByText("Change role to Viewer")).toBeVisible();
  await page.getByText("Revoke access").click();
  await expect(page.getByText("peer")).toHaveCount(0);
  await page.getByText("Kiswahili").click();
  await expect(page.getByText("Wanachama")).toBeVisible();
});

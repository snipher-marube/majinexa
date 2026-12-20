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

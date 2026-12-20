import { test, expect } from "@playwright/test";
test("switch language while connected", async ({ page }) => {
  await page.route("**/api/v1/ready/", (route) =>
    route.fulfill({ json: { status: "ready" } }),
  );
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Service available");
  await page.getByText("Kiswahili").click();
  await expect(page.getByRole("status")).toHaveText("Huduma inapatikana");
});

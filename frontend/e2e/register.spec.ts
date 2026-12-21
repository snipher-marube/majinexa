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
  const updates: object[] = [];
  const orders: object[] = [];
  const repairs: object[] = [];
  const assignments: object[] = [];
  const incidents: object[] = [];
  const inspections: object[] = [];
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
    if (path.endsWith("/memberships/"))
      return send({
        results: [{ id: 7, user_id: "demo", role: "manager" }],
        next: null,
      });
    if (path.endsWith("/work-orders/2/repairs/")) {
      if (request.method() === "GET")
        return send({ results: repairs, next: null });
      const body = request.postDataJSON();
      expect(request.headers()["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
      expect(body).toEqual({
        expected_revision: 0,
        expected_assignment_revision: 1,
        status: "completed",
        note: "Pump serviced",
      });
      const event = {
        actor_id: "demo",
        assignment_revision: 1,
        revision: 1,
        status: body.status,
        note: body.note,
        recorded_at: "2025-02-06T00:00:00Z",
      };
      repairs.unshift(event);
      Object.assign(orders[0], {
        repair_status: event.status,
        repair_revision: 1,
      });
      return route.fulfill({ status: 201, json: event });
    }
    if (path.endsWith("/work-orders/2/assignments/")) {
      if (request.method() === "GET")
        return send({ results: assignments, next: null });
      expect(request.headers()["x-csrftoken"]).toBe("test");
      expect(request.headers()["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
      const body = request.postDataJSON();
      expect(body).toEqual({
        membership_id: 7,
        expected_revision: 0,
        reason: "Site visit",
      });
      const event = {
        revision: 1,
        recipient_id: "demo",
        actor_id: "demo",
        reason: body.reason,
        created_at: "2025-02-05T00:00:00Z",
      };
      assignments.unshift(event);
      Object.assign(orders[0], { assignment: "mine", assignment_revision: 1 });
      return route.fulfill({ status: 201, json: event });
    }
    if (path.endsWith("/incidents/1/updates/")) {
      if (request.method() === "GET")
        return send({ results: updates, next: null });
      const body = request.postDataJSON();
      expect(body).toEqual({
        expected_revision: 0,
        status: "resolved",
        note: "Pipe replaced",
      });
      expect(request.headers()["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
      const update = {
        revision: 1,
        status: body.status,
        note: body.note,
        recorded_at: "2025-02-03T00:00:00Z",
      };
      updates.push(update);
      Object.assign(incidents[0], { status: update.status, revision: 1 });
      return route.fulfill({ status: 201, json: update });
    }
    if (path.endsWith("/work-orders/")) {
      if (request.method() === "GET")
        return send({ results: orders, next: null });
      const body = request.postDataJSON();
      expect(request.headers()["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
      expect(request.headers()["x-csrftoken"]).toBe("test");
      expect(body.incident_id).toBe(orders.length ? null : 1);
      expect(body.priority).toBe(orders.length ? "routine" : "urgent");
      const order = {
        id: orders.length + 1,
        repair_status: "requested",
        repair_revision: 0,
        assignment: "unassigned",
        assignment_revision: 0,
        created_at: "2025-02-04T00:00:00Z",
        ...body,
      };
      orders.unshift(order);
      return route.fulfill({ status: 201, json: order });
    }
    if (path.endsWith("/incidents/")) {
      if (request.method() === "GET")
        return send({ results: incidents, next: null });
      expect(request.headers()["x-csrftoken"]).toBe("test");
      expect(request.headers()["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
      const report = {
        id: 1,
        status: "reported",
        revision: 0,
        recorded_at: "2025-02-02T00:00:00Z",
        ...request.postDataJSON(),
      };
      expect(report.pressure_kpa).toBe("125.125");
      expect(report).not.toHaveProperty("flow_lpm");
      expect(report.category).toBe("leak");
      expect(report.observed_at).toMatch(/Z$/);
      incidents.push(report);
      return route.fulfill({ status: 201, json: report });
    }
    if (path.endsWith("/inspections/")) {
      if (request.method() === "GET")
        return send({ results: inspections, next: null });
      expect(request.headers()["x-csrftoken"]).toBe("test");
      expect(request.headers()["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
      const entry = { id: 1, ...request.postDataJSON() };
      expect(entry.flow_lpm).toBe("0");
      expect(entry.evidence_ref).toBe("LOG-42");
      expect(entry).not.toHaveProperty("pressure_kpa");
      expect(entry.condition).toBe("poor");
      expect(entry.observed_at).toMatch(/Z$/);
      inspections.push(entry);
      return route.fulfill({ status: 201, json: entry });
    }
    if (path.endsWith("/history/"))
      return send({
        results: [{ created_at: "2026-12-20T00:00:00Z", status: asset.status }],
      });
    if (request.method() === "GET")
      return send({
        repair_counts: {
          requested: orders.length - repairs.length,
          in_progress: 0,
          blocked: 0,
          completed: repairs.length,
        },
        mean_completion_seconds: repairs.length ? 7200 : null,
        incident_counts: {
          reported: incidents.length - updates.length,
          in_progress: 0,
          resolved: updates.length,
        },
        count: created ? 1 : 0,
        results: created ? [asset] : [],
      });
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
  const tools = page.getByRole("navigation", { name: "Asset activities" });
  await tools.getByRole("button", { name: "Inspections" }).click();
  await expect(page.getByText(/Register the first asset/)).toBeVisible();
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
  await expect(page.getByLabel("Physical condition")).toBeVisible();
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
  await row.click();
  await tools.getByRole("button", { name: "Inspections" }).click();
  await expect(page.getByText("No inspections recorded.")).toBeVisible();
  await page
    .locator(".inspections")
    .getByLabel("Observed at")
    .fill("2025-01-01T10:30");
  await page.getByLabel("Physical condition").selectOption("poor");
  await page.getByLabel("Findings").fill("Cracked apron");
  const inspection = page.locator(".inspections");
  await inspection.getByText(/Supporting evidence/).click();
  await inspection.getByLabel("Flow (L/min)").fill("0");
  await inspection.getByLabel("Record code").fill("LOG-42");
  await page.getByRole("button", { name: "Record inspection" }).click();
  await expect(page.locator(".inspections li")).toContainText("Cracked apron");
  await expect(row).toContainText("Operational");
  await tools.getByRole("button", { name: "Breakdowns" }).click();
  await expect(page.getByText("No breakdowns reported.")).toBeVisible();
  await page.getByLabel("Breakdown observed at").fill("2025-02-01T12:30");
  await page.getByLabel("Incident category").selectOption("leak");
  await page.getByLabel("Breakdown description").fill("Split pipe");
  const incident = page.locator(".incidents");
  await incident.getByText(/Supporting evidence/).click();
  await incident.getByLabel("Pressure (kPa)").fill("125.125");
  await page.getByRole("button", { name: "Report breakdown" }).click();
  await expect(page.locator(".incidents li")).toContainText("Split pipe");
  await expect(row).toContainText("Operational");
  await expect(
    page.getByRole("region", { name: /Incident reports/ }),
  ).toContainText("Reported 1");
  await page.getByText("Status updates · Reported").click();
  await page.getByLabel("New incident status").selectOption("resolved");
  await page.getByLabel("Progress or resolution note").fill("Pipe replaced");
  await page.getByRole("button", { name: "Update incident" }).click();
  await expect(page.getByText("Status updates · Resolved")).toBeVisible();
  await expect(
    page.getByRole("region", { name: /Incident reports/ }),
  ).toContainText("Resolved 1");
  await expect(page.getByText("Pipe replaced", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Plan work for this report" }).click();
  const work = page.locator(".work-orders");
  await expect(work.getByText("No work orders yet.")).toBeVisible();
  await work.getByLabel("Priority").selectOption("urgent");
  await work.getByLabel("Work requested").fill("Check repaired pipe");
  await work.getByRole("button", { name: "Create work order" }).click();
  await expect(work.locator("li")).toContainText("Breakdown report #1");
  await work.getByLabel("Work requested").fill("Service pump");
  await work.getByRole("button", { name: "Create work order" }).click();
  await expect(work.locator("li")).toHaveCount(2);
  await expect(work.locator("li").first()).toContainText("Service pump");
  const assignment = work.locator(".assignment").first();
  await assignment.locator("summary").click();
  await assignment.getByLabel("Responsible member").selectOption("7");
  await assignment.getByLabel("Reason for change").fill("Site visit");
  await assignment.getByRole("button", { name: "Save assignment" }).click();
  await expect(assignment.locator("summary")).toContainText("Assigned to you");
  await expect(assignment.locator(".assignment-event")).toContainText(
    "Site visit",
  );
  const repair = work.locator(".repair-progress").first();
  await repair.locator("summary").click();
  await repair.getByLabel("Repair status").selectOption("completed");
  await repair.getByLabel("Repair note").fill("Pump serviced");
  await repair.getByRole("button", { name: "Record repair update" }).click();
  await expect(repair.locator("summary")).toContainText("Completed");
  const dashboard = page.getByRole("region", { name: /Maintenance/ });
  await expect(dashboard).toContainText("Open 1 · Completed 50%");
  await expect(dashboard).toContainText("2 hr");
  await expect(
    repair.getByText("Pump serviced", { exact: true }),
  ).toBeVisible();
  await expect(
    repair.getByLabel("Repair status").locator("option"),
  ).toHaveCount(2);
  await work.locator(":scope > summary").click();
  await tools.getByRole("button", { name: "Work orders" }).click();
  const source = page.waitForRequest((r) =>
    r.url().includes("/incidents/?incident_id=1"),
  );
  await work.getByRole("button", { name: "Breakdown report #1" }).click();
  await source;
  await expect(incident.getByText("Split pipe")).toBeVisible();
  await expect(repair.getByText(/Recorded by · demo/)).toBeVisible();
  const linked = page.waitForRequest((r) =>
    r.url().includes("/work-orders/?page=1&incident_id=1"),
  );
  await incident.getByText("View linked work orders").click();
  await linked;
  await work.getByText("Show all work orders").click();
  await incident.getByRole("button", { name: "Show all breakdowns" }).click();
  await page.getByText("Kiswahili").click();
  await expect(work.locator("li").last()).toContainText("Dharura");
  await expect(repair.locator("summary")).toContainText("Imekamilika");
  await expect(assignment.locator("summary")).toContainText(
    "Umepangiwa kazi hii",
  );
  await expect(page.locator(".incident-progress summary")).toContainText(
    "Imetatuliwa",
  );
  await expect(page.locator(".incidents li")).toContainText("Uvujaji");
  await expect(page.locator(".inspections li")).toContainText("Mbaya");
  await expect(inspection.locator("li")).toContainText("Mtiririko (L/min) · 0");
  await expect(inspection.locator("li")).toContainText("LOG-42");
  await expect(incident.locator("li")).toContainText(
    "Shinikizo (kPa) · 125.125",
  );
  await expect(row).toContainText("Inafanya kazi");
  for (const width of [390, 420, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

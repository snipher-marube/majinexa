import { expect, test } from "vitest";
import { validFields, validObservation } from "./draftFields";

const asset = {
  name: "Kisima",
  code: "BH-01",
  owner: "County",
  operator: "Group",
  kind: "well",
  status: "unknown",
  latitude: "-90",
  longitude: "180",
};

test("accepts field form strings including coordinate limits", () => {
  expect(validFields(asset)).toBe(true);
  expect(validFields({ ...asset, latitude: "-.25", longitude: "1e-5" })).toBe(
    true,
  );
});

test.each([
  { latitude: "90.1" },
  { longitude: "-180.001" },
  { latitude: "NaN" },
  { longitude: "0xff" },
  { latitude: 0 },
  { latitude: "1e999" },
  { name: " " },
  { operator: "a".repeat(121) },
  { owner: null },
  { code: "A".repeat(49) },
  { code: "-01" },
  { name: "a\0b" },
  { kind: "river" },
  { status: "pending" },
  { unexpected: "extra" },
])("rejects malformed draft fields %j", (change) => {
  expect(validFields({ ...asset, ...change })).toBe(false);
});

test("rejects incomplete records and non-objects", () => {
  for (const row of [null, [], { name: "Only" }, "text", 123]) {
    expect(validFields(row)).toBe(false);
  }
});

test("inspection drafts bind an asset and validate the exact observation payload", () => {
  const inspection = {
    condition: "poor",
    findings: "Damaged",
    observed_at: "2025-01-01T12:00:00.000Z",
    flow_lpm: "0",
    pressure_kpa: "123.450",
    evidence_ref: "LOG_1",
  };
  const draft = {
    assetId: "00000000-0000-4000-8000-000000000001",
    code: "BH-1",
    inspection,
  };
  expect(validObservation(draft)).toBe(true);
  expect(validFields(draft)).toBe(false);
  expect(validObservation({ ...draft, assetId: "../other" })).toBe(false);
  expect(validObservation({ ...draft, code: "" })).toBe(false);
  for (const invalid of [
    { condition: "down" },
    { observed_at: "2099-01-01T00:00:00.000Z" },
    { observed_at: "yesterday" },
    { findings: "  " },
    { findings: "a".repeat(1001) },
    { pressure_kpa: "0.0001" },
    { flow_lpm: "-1" },
    { evidence_ref: "https://example.org" },
    { inspector: "other" },
  ]) {
    expect(
      validObservation({ ...draft, inspection: { ...inspection, ...invalid } }),
    ).toBe(false);
  }
});

test("breakdowns require a known category and reject inspection or server fields", () => {
  const incident = {
    category: "leak",
    observed_at: "2025-01-01T12:00:00.000Z",
    findings: "Broken pipe",
    pressure_kpa: "0",
  };
  const draft = {
    assetId: "00000000-0000-4000-8000-000000000001",
    code: "BH-1",
    incident,
  };
  expect(validObservation(draft)).toBe(true);
  for (const invalid of [
    { category: "unknown" },
    { condition: "poor" },
    { status: "resolved" },
    { reporter: "other" },
    { pressure_kpa: "-1" },
  ]) {
    expect(
      validObservation({ ...draft, incident: { ...incident, ...invalid } }),
    ).toBe(false);
  }
  expect(validObservation({ ...draft, inspection: incident })).toBe(false);
});

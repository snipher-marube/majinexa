import { expect, test } from "vitest";
import { validFields } from "./draftFields";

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

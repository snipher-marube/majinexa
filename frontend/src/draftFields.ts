export const states = ["unknown", "working", "limited", "down"] as const;
export const kinds = [
  "borehole",
  "well",
  "spring",
  "tap",
  "tank",
  "other",
] as const;

const fields = [
  "name",
  "code",
  "owner",
  "operator",
  "kind",
  "status",
  "latitude",
  "longitude",
] as const;
type Fields = Record<(typeof fields)[number], string>;

function coordinate(value: string, limit: number) {
  return (
    /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) &&
    Math.abs(Number(value)) <= limit
  );
}

export function validFields(value: unknown): value is Fields {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== fields.length
  )
    return false;
  const row = value as Fields;
  return (
    fields.every((key) => {
      const text = row[key];
      return (
        Object.hasOwn(row, key) &&
        typeof text === "string" &&
        text.trim().length > 0 &&
        text.length <= 120 &&
        !text.includes("\0")
      );
    }) &&
    /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/.test(row.code) &&
    kinds.some((kind) => kind === row.kind) &&
    states.some((state) => state === row.status) &&
    coordinate(row.latitude, 90) &&
    coordinate(row.longitude, 180)
  );
}

export type InspectionTarget = { assetId: string; code: string };
export type InspectionDraft = InspectionTarget & {
  inspection: {
    observed_at: string;
    condition: "good" | "fair" | "poor" | "critical";
    findings: string;
    flow_lpm?: string;
    pressure_kpa?: string;
    evidence_ref?: string;
  };
};

export function validInspection(value: unknown): value is InspectionDraft {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 3)
    return false;
  const { assetId, code, inspection } = value as InspectionDraft;
  if (
    typeof assetId !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(assetId) ||
    typeof code !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/.test(code) ||
    !inspection ||
    typeof inspection !== "object" ||
    !Object.entries(inspection).every(
      ([k, v]) =>
        [
          "observed_at",
          "condition",
          "findings",
          "flow_lpm",
          "pressure_kpa",
          "evidence_ref",
        ].includes(k) && typeof v === "string",
    )
  )
    return false;
  const { observed_at, condition, findings, evidence_ref } = inspection;
  const time = Date.parse(observed_at);
  return (
    Number.isFinite(time) &&
    time <= Date.now() &&
    new Date(time).toISOString() === observed_at &&
    ["good", "fair", "poor", "critical"].includes(condition) &&
    Boolean(findings?.trim()) &&
    findings.length <= 1000 &&
    !findings.includes("\0") &&
    (evidence_ref === undefined ||
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(evidence_ref)) &&
    [inspection.flow_lpm, inspection.pressure_kpa].every(
      (v) => v === undefined || /^\d{1,7}(?:\.\d{1,3})?$/.test(v),
    )
  );
}

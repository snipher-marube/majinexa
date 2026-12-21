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

export type ObservationTarget = { assetId: string; code: string };
type Observation = {
  observed_at: string;
  findings: string;
  flow_lpm?: string;
  pressure_kpa?: string;
  evidence_ref?: string;
};
const categories = [
  "mechanical",
  "electrical",
  "leak",
  "blockage",
  "structural",
  "other",
] as const;
export type ObservationDraft = ObservationTarget &
  (
    | {
        inspection: Observation & {
          condition: "good" | "fair" | "poor" | "critical";
        };
      }
    | { incident: Observation & { category: (typeof categories)[number] } }
  );
export function validObservation(value: unknown): value is ObservationDraft {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 3)
    return false;
  const draft = value as ObservationDraft;
  const { assetId, code } = draft;
  const isIncident = Object.hasOwn(draft, "incident");
  const observation = "incident" in draft ? draft.incident : draft.inspection;
  if (
    typeof assetId !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(assetId) ||
    typeof code !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/.test(code) ||
    !observation ||
    typeof observation !== "object" ||
    !Object.entries(observation).every(
      ([k, v]) =>
        [
          "observed_at",
          isIncident ? "category" : "condition",
          "findings",
          "flow_lpm",
          "pressure_kpa",
          "evidence_ref",
        ].includes(k) && typeof v === "string",
    )
  )
    return false;
  const { observed_at, findings, evidence_ref } = observation;
  const time = Date.parse(observed_at);
  return (
    Number.isFinite(time) &&
    time <= Date.now() &&
    new Date(time).toISOString() === observed_at &&
    ("category" in observation
      ? categories.includes(observation.category)
      : ["good", "fair", "poor", "critical"].includes(observation.condition)) &&
    Boolean(findings?.trim()) &&
    findings.length <= 1000 &&
    !findings.includes("\0") &&
    (evidence_ref === undefined ||
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(evidence_ref)) &&
    [observation.flow_lpm, observation.pressure_kpa].every(
      (v) => v === undefined || /^\d{1,7}(?:\.\d{1,3})?$/.test(v),
    )
  );
}

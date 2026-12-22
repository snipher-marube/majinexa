import {
  validFields,
  validObservation,
  type ObservationTarget,
} from "./draftFields";
import { createContext } from "react";
import { db } from "./preferences";

export const draftLimit = 100;
export type Capture = {
  targets?: ObservationTarget[];
  pending: number;
  scope: string;
  key: CryptoKey;
  name: string;
};
export type Correction = {
  row: Revision & { fields: Fields };
  key: CryptoKey;
  name: string;
};
export const FieldMode = createContext<
  (value: Capture | Correction | null) => void
>(() => {});
type Draft = {
  id: string;
  scope: string;
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
};
export const drafts = db.table<Draft, string>("drafts");
const encoder = new TextEncoder();
export async function access(user: string, org: string, usage: KeyUsage) {
  const response = await fetch(
    "/api/v1/organizations/" + org + "/assets/draft-key/",
    { cache: "no-store", signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok) throw Error();
  const data = await response.json();
  if (data.user_id !== user) throw Error();
  return crypto.subtle.importKey(
    "raw",
    Uint8Array.from(atob(data.key), (c) => c.charCodeAt(0)),
    "AES-GCM",
    false,
    usage === "decrypt" ? ["decrypt", "encrypt"] : [usage],
  );
}
function params({ id, scope, iv }: Omit<Draft, "ciphertext">) {
  return {
    name: "AES-GCM",
    iv,
    additionalData: encoder.encode(scope + "/" + id),
  };
}
export async function store(
  capture: Capture,
  form: FormData,
  target?: ObservationTarget,
  kind: "inspection" | "incident" = "inspection",
) {
  if (capture.targets && (!target || !capture.targets.includes(target)))
    throw Error("invalid");
  const record = {
    id: crypto.randomUUID(),
    scope: capture.scope,
    iv: crypto.getRandomValues(new Uint8Array(12)),
  };
  const fields = parseForm(form, target, kind);
  const ciphertext = await seal(record, capture.key, fields, true);
  return db.transaction("rw", drafts, async () => {
    const count = await drafts.where({ scope: capture.scope }).count();
    if (count >= draftLimit) throw Error("full");
    await drafts.add({ ...record, ciphertext });
    return count + 1;
  });
}

function parseForm(
  form: FormData,
  target?: ObservationTarget,
  kind = "inspection",
) {
  const data = Object.fromEntries(form);
  if (target) {
    for (const name of ["flow_lpm", "pressure_kpa", "evidence_ref"])
      if (!data[name]) delete data[name];
    const observed = new Date(String(data.observed_at));
    if (!Number.isFinite(observed.valueOf())) throw Error("invalid");
    data.observed_at = observed.toISOString();
  }
  const fields: unknown = target
    ? { assetId: target.assetId, code: target.code, [kind]: data }
    : data;
  if (!validObservation(fields) && !validFields(fields)) throw Error("invalid");
  return fields;
}

type Fields = ReturnType<typeof parseForm>;
type Revision = Omit<Draft, "ciphertext">;
function seal(
  record: Revision,
  key: CryptoKey,
  fields: Fields,
  editable: boolean,
) {
  return crypto.subtle.encrypt(
    params(record),
    key,
    encoder.encode(
      JSON.stringify(editable ? { editable: true, fields } : fields),
    ),
  );
}

// Serialize comparisons with writes across tabs. Every replacement rotates the IV.
export async function replaceDraft(previous: Revision, next?: Draft) {
  await db.transaction("rw", drafts, async () => {
    const current = await drafts.get(previous.id);
    if (
      !current ||
      current.scope !== previous.scope ||
      !previous.iv.every((byte, i) => byte === current.iv[i])
    )
      throw Error("stale");
    if (next) await drafts.put(next);
    else await drafts.delete(previous.id);
  });
}

export async function revise(
  previous: Revision,
  key: CryptoKey,
  original: Fields,
  change: FormData | "lock" | "unlock",
) {
  const fields =
    typeof change === "string"
      ? original
      : parseForm(
          change,
          "assetId" in original ? original : undefined,
          "incident" in original ? "incident" : "inspection",
        );
  const editable = change !== "lock";
  const record = {
    id: previous.id,
    scope: previous.scope,
    iv: crypto.getRandomValues(new Uint8Array(12)),
  };
  await replaceDraft(previous, {
    ...record,
    ciphertext: await seal(record, key, fields, editable),
  });
  return { ...record, fields, editable };
}

export async function readDrafts(scope: string, key: CryptoKey) {
  const rows = await drafts.where({ scope }).toArray();
  return Promise.all(
    rows.map(async (row) => {
      try {
        if (
          typeof row.id !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            row.id,
          ) ||
          !(row.iv instanceof Uint8Array) ||
          row.iv.length !== 12 ||
          !(row.ciphertext instanceof ArrayBuffer)
        )
          throw Error();
        const plain = await crypto.subtle.decrypt(
          params(row),
          key,
          row.ciphertext,
        );
        const data = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(plain),
        );
        const editable = data?.editable === true;
        const fields: unknown = editable ? data.fields : data;
        return {
          id: row.id,
          scope,
          iv: row.iv,
          editable,
          fields:
            validFields(fields) || validObservation(fields) ? fields : null,
        };
      } catch {
        return { id: row.id, scope, iv: row.iv, editable: false, fields: null };
      }
    }),
  );
}

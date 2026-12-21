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
export const FieldMode = createContext<(value: Capture | null) => void>(
  () => {},
);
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
    [usage],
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
  const data = Object.fromEntries(form);
  if (target) {
    for (const name of ["flow_lpm", "pressure_kpa", "evidence_ref"])
      if (!data[name]) delete data[name];
    const observed = new Date(String(data.observed_at));
    if (!Number.isFinite(observed.valueOf())) throw Error("invalid");
    data.observed_at = observed.toISOString();
  }
  const fields = target ? { ...target, [kind]: data } : data;
  if (!(target ? validObservation(fields) : validFields(fields)))
    throw Error("invalid");
  const plain = encoder.encode(JSON.stringify(fields));
  const ciphertext = await crypto.subtle.encrypt(
    params(record),
    capture.key,
    plain,
  );
  return db.transaction("rw", drafts, async () => {
    const count = await drafts.where({ scope: capture.scope }).count();
    if (count >= draftLimit) throw Error("full");
    await drafts.add({ ...record, ciphertext });
    return count + 1;
  });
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
        const fields: unknown = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(plain),
        );
        return {
          id: row.id,
          fields:
            validFields(fields) || validObservation(fields) ? fields : null,
        };
      } catch {
        return { id: row.id, fields: null };
      }
    }),
  );
}

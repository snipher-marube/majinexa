import { createContext } from "react";
import { db } from "./preferences";

export type Capture = { scope: string; key: CryptoKey; name: string };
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
export async function store(capture: Capture, form: FormData) {
  const record = {
    id: crypto.randomUUID(),
    scope: capture.scope,
    iv: crypto.getRandomValues(new Uint8Array(12)),
  };
  const plain = encoder.encode(JSON.stringify(Object.fromEntries(form)));
  const ciphertext = await crypto.subtle.encrypt(
    params(record),
    capture.key,
    plain,
  );
  await drafts.add({ ...record, ciphertext });
}
export async function readDrafts(scope: string, key: CryptoKey) {
  const rows = await drafts.where({ scope }).toArray();
  return Promise.all(
    rows.map(async (row) => {
      try {
        const plain = await crypto.subtle.decrypt(
          params(row),
          key,
          row.ciphertext,
        );
        return {
          id: row.id,
          fields: JSON.parse(new TextDecoder().decode(plain)) as Record<
            string,
            string
          >,
        };
      } catch {
        return { id: row.id, fields: null };
      }
    }),
  );
}

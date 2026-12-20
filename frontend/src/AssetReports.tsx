import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { copy } from "./AssetFields";

type Entry = {
  id: number;
  observed_at: string;
  condition?: string;
  category?: string;
  findings: string;
};
const inspections = {
  en: {
    title: "Field inspections",
    date: "Observed at (local time)",
    classification: "Physical condition",
    choices: { good: "Good", fair: "Fair", poor: "Poor", critical: "Critical" },
    notes: "Findings",
    save: "Record inspection",
    empty: "No inspections recorded.",
    invalid:
      "Check the condition, findings and observation time. Future times are invalid.",
    hint: "Describe the asset only. Leave out personal information.",
  },
  sw: {
    title: "Ukaguzi wa miundombinu",
    date: "Muda wa ukaguzi (saa za eneo lako)",
    classification: "Hali ya kifaa",
    choices: {
      good: "Nzuri",
      fair: "Wastani",
      poor: "Mbaya",
      critical: "Mahututi",
    },
    notes: "Matokeo",
    save: "Hifadhi ukaguzi",
    empty: "Hakuna ukaguzi uliorekodiwa.",
    invalid: "Kagua hali, matokeo na muda wa ukaguzi. Usitumie muda ujao.",
    hint: "Eleza kifaa pekee. Usiweke taarifa binafsi.",
  },
};
const incidents = {
  en: {
    title: "Breakdown reports",
    date: "Breakdown observed at (local time)",
    classification: "Incident category",
    choices: {
      mechanical: "Mechanical failure",
      electrical: "Electrical failure",
      leak: "Leak or burst",
      blockage: "Blockage",
      structural: "Structural damage",
      other: "Other",
    },
    notes: "Breakdown description",
    save: "Report breakdown",
    empty: "No breakdowns reported.",
    invalid:
      "Check the category, description and observation time. Future times are invalid.",
    hint: "Describe what failed and how service was affected. Leave out personal information.",
  },
  sw: {
    title: "Ripoti za hitilafu",
    date: "Muda wa kuona hitilafu (saa za eneo lako)",
    classification: "Aina ya hitilafu",
    choices: {
      mechanical: "Hitilafu ya mitambo",
      electrical: "Hitilafu ya umeme",
      leak: "Uvujaji au kupasuka",
      blockage: "Kuziba",
      structural: "Uharibifu wa muundo",
      other: "Nyingine",
    },
    notes: "Maelezo ya hitilafu",
    save: "Ripoti hitilafu",
    empty: "Hakuna hitilafu zilizoripotiwa.",
    invalid: "Kagua aina ya hitilafu, maelezo na muda. Usitumie muda ujao.",
    hint: "Eleza hitilafu na athari zake kwa huduma. Usiweke taarifa binafsi.",
  },
};
export default function AssetReports({
  kind,
  url,
  lang,
  manager,
}: {
  kind: "inspections" | "incidents";
  url: string;
  lang: keyof typeof copy;
  manager: boolean;
}) {
  const t = kind === "inspections" ? inspections[lang] : incidents[lang],
    field = kind === "inspections" ? "condition" : "category",
    choices: Record<string, string> = t.choices,
    common = copy[lang];
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const history = useQuery({
    queryKey: [url, page],
    enabled: open,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(url + "?page=" + page, {
        signal,
        cache: "no-store",
      });
      if (!response.ok) throw Error();
      return response.json() as Promise<{
        results: Entry[];
        next: string | null;
      }>;
    },
  });
  const pending = useRef<{ body: string; key: string } | null>(null);
  const save = useMutation({
    networkMode: "always",
    gcTime: 0,
    retry: false,
    mutationFn: async (body: string) => {
      const token = document.cookie
        .split("; ")
        .find((c) => c.startsWith("csrftoken="))
        ?.split("=")[1];
      if (!token) throw Error();
      if (pending.current?.body !== body)
        pending.current = { body, key: crypto.randomUUID() };
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "X-CSRFToken": token,
          "Idempotency-Key": pending.current.key,
          "Content-Type": "application/json",
        },
        body,
        signal: AbortSignal.timeout(15000),
      });
      if (response.status !== 201) throw Error(String(response.status));
      pending.current = null;
    },
  });
  return (
    <details
      className={"asset-reports " + kind}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>{t.title}</summary>
      {manager && (
        <form
          className="assetform"
          onChange={() => save.reset()}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fields = new FormData(form);
            const observed = new Date(String(fields.get("observed_at")));
            if (!Number.isFinite(observed.valueOf())) return;
            const body = JSON.stringify({
              ...Object.fromEntries(fields),
              observed_at: observed.toISOString(),
            });
            save.mutate(body, {
              onSuccess: () => {
                form.reset();
                if (page === 1) void history.refetch();
                else setPage(1);
              },
            });
          }}
        >
          <label>
            {t.date}
            <input
              name="observed_at"
              type="datetime-local"
              required
              disabled={save.isPending}
            />
          </label>
          <label>
            {t.classification}
            <select
              name={field}
              required
              defaultValue=""
              disabled={save.isPending}
            >
              <option disabled value="">
                —
              </option>
              {Object.keys(choices).map((c) => (
                <option value={c} key={c}>
                  {choices[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="workspace-body">
            {t.notes}
            <textarea
              name="findings"
              required
              maxLength={1000}
              rows={3}
              disabled={save.isPending}
            />
            <small>{t.hint}</small>
          </label>
          <button className="primary" disabled={save.isPending}>
            {t.save}
          </button>
          {save.isError && (
            <p role="alert">
              {save.error.message === "400" ? t.invalid : common.error}
            </p>
          )}
          {save.isSuccess && <p role="status">{common.saved}</p>}
        </form>
      )}
      {history.isError ? (
        <p role="alert">
          {common.error}{" "}
          <button onClick={() => void history.refetch()}>
            {common.refresh}
          </button>
        </p>
      ) : history.isPending ? (
        <p>{common.wait}</p>
      ) : history.data.results.length ? (
        <ol>
          {history.data.results.map((row) => (
            <li key={row.id}>
              <strong>{choices[row[field] ?? ""]}</strong> ·{" "}
              {new Date(row.observed_at).toLocaleString(lang)}
              <p>{row.findings}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p>{t.empty}</p>
      )}
      {page > 1 && (
        <button onClick={() => setPage(page - 1)}>{common.previous}</button>
      )}
      {history.data?.next && (
        <button onClick={() => setPage(page + 1)}>{common.next}</button>
      )}
    </details>
  );
}

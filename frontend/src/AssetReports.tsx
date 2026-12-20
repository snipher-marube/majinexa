import { useReportPost } from "./useReportPost";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { copy } from "./AssetFields";

const evidenceLabels = {
  en: {
    title: "Supporting evidence (optional)",
    flow_lpm: "Flow (L/min)",
    pressure_kpa: "Pressure (kPa)",
    evidence_ref: "Record code",
    hint: "Use an internal code with letters, numbers, hyphens or underscores. Leave out personal details and links. Leave unmeasured readings blank.",
    invalid: "Check the readings and record code.",
  },
  sw: {
    title: "Ushahidi (si lazima)",
    flow_lpm: "Mtiririko (L/min)",
    pressure_kpa: "Shinikizo (kPa)",
    evidence_ref: "Msimbo wa rekodi",
    hint: "Tumia msimbo wa ndani wenye herufi, nambari, vistari au mistari ya chini. Usiweke taarifa binafsi wala viungo. Acha nafasi wazi ikiwa hukupima.",
    invalid: "Kagua vipimo na msimbo wa rekodi.",
  },
};
const evidenceFields = ["flow_lpm", "pressure_kpa", "evidence_ref"] as const;
type Entry = {
  flow_lpm?: string | null;
  pressure_kpa?: string | null;
  evidence_ref?: string;
  status?: IncidentState;
  revision?: number;
  recorded_at: string;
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
  onOrder,
  source = null,
  clearSource,
  url,
  lang,
  manager,
}: {
  source?: number | null;
  clearSource?: () => void;
  onOrder?: (id: number) => void;
  kind: "inspections" | "incidents";
  url: string;
  lang: keyof typeof copy;
  manager: boolean;
}) {
  const evidence = evidenceLabels[lang];
  const t = kind === "inspections" ? inspections[lang] : incidents[lang],
    field = kind === "inspections" ? "condition" : "category",
    choices: Record<string, string> = t.choices,
    common = copy[lang];
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const history = useQuery({
    queryKey: [url, source, page],
    enabled: open,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        url + (source === null ? "?page=" + page : "?incident_id=" + source),
        {
          signal,
          cache: "no-store",
        },
      );
      if (!response.ok) throw Error();
      return response.json() as Promise<{
        results: Entry[];
        next: string | null;
      }>;
    },
  });
  const save = useReportPost(url);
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
            for (const name of evidenceFields)
              if (!fields.get(name)) fields.delete(name);
            const observed = new Date(String(fields.get("observed_at")));
            if (!Number.isFinite(observed.valueOf())) return;
            const body = JSON.stringify({
              ...Object.fromEntries(fields),
              observed_at: observed.toISOString(),
            });
            save.mutate(body, {
              onSuccess: () => {
                form.reset();
                clearSource?.();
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
          <details className="workspace-body">
            <summary>{evidence.title}</summary>
            <small>{evidence.hint}</small>
            <fieldset className="assetform" disabled={save.isPending}>
              {(["flow_lpm", "pressure_kpa"] as const).map((name) => (
                <label key={name}>
                  {evidence[name]}
                  <input
                    type="number"
                    min="0"
                    max="9999999.999"
                    step="0.001"
                    name={name}
                  />
                </label>
              ))}
              <label>
                {evidence.evidence_ref}
                <input
                  name="evidence_ref"
                  autoComplete="off"
                  maxLength={48}
                  pattern="[A-Za-z0-9][A-Za-z0-9_\-]*"
                />
              </label>
            </fieldset>
          </details>
          <button className="primary" disabled={save.isPending}>
            {t.save}
          </button>
          {save.isError && (
            <p role="alert">
              {save.error.message === "400"
                ? t.invalid + " " + evidence.invalid
                : common.error}
            </p>
          )}
          {save.isSuccess && <p role="status">{common.saved}</p>}
        </form>
      )}
      {source !== null && (
        <div>
          <strong>#{source}</strong>{" "}
          <button
            className="all-reports"
            onClick={() => {
              setPage(1);
              clearSource?.();
            }}
          >
            {lang === "en" ? "Show all breakdowns" : "Onyesha hitilafu zote"}
          </button>
        </div>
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
              {kind === "incidents" && <code>#{row.id} </code>}
              <strong>{choices[row[field] ?? ""]}</strong> ·{" "}
              {new Date(row.observed_at).toLocaleString(lang)}
              <p>{row.findings}</p>
              {evidenceFields.map(
                (name) =>
                  row[name] && (
                    <p key={name}>
                      {evidence[name]} · <strong>{row[name]}</strong>
                    </p>
                  ),
              )}
              {kind === "incidents" &&
                row.status &&
                row.revision !== undefined && (
                  <Progress
                    url={url + row.id + "/updates/"}
                    status={row.status}
                    revision={row.revision}
                    recorded={row.recorded_at}
                    lang={lang}
                    manager={manager}
                    refresh={() => history.refetch()}
                  />
                )}
              {manager && onOrder && (
                <button type="button" onClick={() => onOrder(row.id)}>
                  {lang === "en"
                    ? "Plan work for this report"
                    : "Panga kazi kwa ripoti hii"}
                </button>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>{t.empty}</p>
      )}
      {source === null && page > 1 && (
        <button onClick={() => setPage(page - 1)}>{common.previous}</button>
      )}
      {source === null && history.data?.next && (
        <button onClick={() => setPage(page + 1)}>{common.next}</button>
      )}
    </details>
  );
}

type IncidentState = "reported" | "in_progress" | "resolved";
type Update = {
  status: IncidentState;
  revision: number;
  note: string;
  recorded_at: string;
};
const progressLabels = {
  en: {
    reported: "Reported",
    in_progress: "In progress",
    resolved: "Resolved",
    history: "Status updates",
    change: "New incident status",
    note: "Progress or resolution note",
    save: "Update incident",
    conflict: "Incident changed. Review the latest update before saving again.",
    invalid: "Select a new status and enter a note.",
  },
  sw: {
    reported: "Imeripotiwa",
    in_progress: "Inashughulikiwa",
    resolved: "Imetatuliwa",
    history: "Historia ya hitilafu",
    change: "Hali mpya ya hitilafu",
    note: "Maelezo ya maendeleo au suluhisho",
    save: "Sasisha hitilafu",
    conflict: "Hali imebadilika. Kagua taarifa mpya kabla ya kuhifadhi tena.",
    invalid: "Chagua hali mpya na uandike maelezo.",
  },
};
function Progress({
  url,
  status,
  revision,
  recorded,
  lang,
  manager,
  refresh,
}: {
  url: string;
  status: IncidentState;
  revision: number;
  recorded: string;
  lang: keyof typeof copy;
  manager: boolean;
  refresh: () => Promise<unknown>;
}) {
  const t = progressLabels[lang],
    common = copy[lang];
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const save = useReportPost(url);
  const history = useQuery({
    queryKey: [url, page, revision],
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
        results: Update[];
        next: string | null;
      }>;
    },
  });
  function reload() {
    setPage(1);
    void refresh();
    if (page === 1) void history.refetch();
  }
  return (
    <details
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="incident-progress"
    >
      <summary>
        {t.history} · {t[status]}
      </summary>
      {manager && (
        <form
          className="assetform"
          onChange={() => save.reset()}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const body = JSON.stringify({
              ...Object.fromEntries(new FormData(form)),
              expected_revision: revision,
            });
            save.mutate(body, {
              onSuccess: () => {
                form.reset();
                reload();
              },
              onError: (error) => {
                if (error.message === "409") reload();
              },
            });
          }}
        >
          <label>
            {t.change}
            <select
              key={revision}
              required
              name="status"
              defaultValue=""
              disabled={save.isPending}
            >
              <option disabled value="">
                —
              </option>
              {status !== "in_progress" && (
                <option value="in_progress">{t.in_progress}</option>
              )}
              {status !== "resolved" && (
                <option value="resolved">{t.resolved}</option>
              )}
            </select>
          </label>
          <label>
            {t.note}
            <textarea
              required
              name="note"
              maxLength={1000}
              disabled={save.isPending}
            />
          </label>
          <button disabled={save.isPending} className="primary">
            {t.save}
          </button>
          {save.isError && (
            <p role="alert">
              {save.error.message === "409"
                ? t.conflict
                : save.error.message === "400"
                  ? t.invalid
                  : common.error}
            </p>
          )}
          {save.isSuccess && <p role="status">{common.saved}</p>}
        </form>
      )}
      {history.isError ? (
        <p role="alert">
          {common.error} <button onClick={reload}>{common.refresh}</button>
        </p>
      ) : history.isPending ? (
        <p>{common.wait}</p>
      ) : (
        <>
          {history.data.results.map((item) => (
            <div key={item.revision}>
              <strong>{t[item.status]}</strong> ·{" "}
              {new Date(item.recorded_at).toLocaleString(lang)}
              <p>{item.note}</p>
            </div>
          ))}
          {!history.data.next && (
            <p>
              {t.reported} · {new Date(recorded).toLocaleString(lang)}
            </p>
          )}
        </>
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

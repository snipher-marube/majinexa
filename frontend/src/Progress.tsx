import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { copy } from "./AssetFields";
import { useReportPost } from "./useReportPost";
export type IncidentState = "reported" | "in_progress" | "resolved";
export type RepairState = "requested" | "in_progress" | "blocked" | "completed";
type Update = {
  status: IncidentState | RepairState;
  actor_id?: string;
  assignment_revision?: number;
  revision: number;
  note: string;
  recorded_at: string;
};
export const progressLabels = {
  en: {
    requested: "Requested",
    blocked: "Blocked",
    completed: "Completed",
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
    requested: "Imeombwa",
    blocked: "Imekwama",
    completed: "Imekamilika",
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
const repairLabels = {
  en: {
    history: "Repair history",
    change: "Repair status",
    note: "Repair note",
    save: "Record repair update",
    conflict:
      "Work order changed. Review the repair history and assignment before saving again.",
    invalid: "Choose a repair status and describe the work or blocker.",
    reopen: "Reopen · In progress",
  },
  sw: {
    history: "Historia ya matengenezo",
    change: "Hali ya matengenezo",
    note: "Maelezo ya matengenezo",
    save: "Hifadhi taarifa ya matengenezo",
    conflict:
      "Agizo limebadilika. Kagua historia na mgawo kabla ya kuhifadhi tena.",
    invalid: "Chagua hali ya matengenezo na ueleze kazi au kikwazo.",
    reopen: "Fungua tena · Inashughulikiwa",
  },
};
export default function Progress({
  assignmentRevision,
  url,
  status,
  revision,
  recorded,
  lang,
  manager,
  refresh,
}: {
  assignmentRevision?: number;
  url: string;
  status: IncidentState | RepairState;
  revision: number;
  recorded: string;
  lang: keyof typeof copy;
  manager: boolean;
  refresh: () => Promise<unknown>;
}) {
  const repair = assignmentRevision !== undefined;
  const t = { ...progressLabels[lang], ...(repair ? repairLabels[lang] : {}) },
    common = copy[lang];
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const save = useReportPost(url);
  const history = useQuery({
    queryKey: [url, page, revision, manager],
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
      className={repair ? "repair-progress" : "incident-progress"}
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
              expected_assignment_revision: assignmentRevision,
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
              key={revision + "-" + assignmentRevision}
              required
              name="status"
              defaultValue=""
              disabled={save.isPending}
            >
              <option disabled value="">
                —
              </option>
              {repair ? (
                <>
                  <option value="in_progress">
                    {status === "completed"
                      ? repairLabels[lang].reopen
                      : t.in_progress}
                  </option>
                  {status !== "completed" && (
                    <>
                      <option value="blocked">{t.blocked}</option>
                      <option value="completed">{t.completed}</option>
                    </>
                  )}
                </>
              ) : (
                <>
                  {status !== "in_progress" && (
                    <option value="in_progress">{t.in_progress}</option>
                  )}
                  {status !== "resolved" && (
                    <option value="resolved">{t.resolved}</option>
                  )}
                </>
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
              {repair && manager && item.actor_id && (
                <small>
                  {lang === "en" ? "Recorded by" : "Imerekodiwa na"} ·{" "}
                  {item.actor_id}
                  <br />
                  {lang === "en" ? "Assignment revision" : "Toleo la ugawaji"} #
                  {item.assignment_revision}
                </small>
              )}
            </div>
          ))}
          {!history.data.next && (
            <p>
              {repair ? t.requested : t.reported} ·{" "}
              {new Date(recorded).toLocaleString(lang)}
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

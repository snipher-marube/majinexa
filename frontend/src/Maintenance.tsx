import Progress, {
  progressLabels,
  type IncidentState,
  type RepairState,
} from "./Progress";
import { Assignment, type Responsibility } from "./Assignment";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { copy } from "./AssetFields";
import AssetReports from "./AssetReports";
import { useReportPost } from "./useReportPost";

type Order = Responsibility & {
  id: number;
  repair_status: RepairState;
  repair_revision: number;
  priority: "routine" | "urgent";
  instructions: string;
  incident_id: number | null;
  created_at: string;
};
const labels = {
  en: {
    title: "Work orders",
    priority: "Priority",
    routine: "Routine",
    urgent: "Urgent",
    instructions: "Work requested",
    hint: "Describe the task without personal details.",
    source: "Breakdown report",
    unlink: "Remove link",
    save: "Create work order",
    empty: "No work orders yet.",
    invalid: "Select a priority and describe the work.",
    missing: "Report unavailable. Check the linked report.",
  },
  sw: {
    title: "Maagizo ya kazi",
    priority: "Kipaumbele",
    routine: "Kawaida",
    urgent: "Dharura",
    instructions: "Kazi inayohitajika",
    hint: "Eleza kazi bila taarifa binafsi.",
    source: "Ripoti ya hitilafu",
    unlink: "Ondoa kiungo",
    save: "Unda agizo la kazi",
    empty: "Hakuna maagizo ya kazi bado.",
    invalid: "Chagua kipaumbele na ueleze kazi.",
    missing: "Ripoti haipatikani. Kagua ripoti iliyounganishwa.",
  },
};
export default function Maintenance({
  incidentStatus,
  refreshDashboard,
  repairStatus,
  roster,
  base,
  lang,
  manager,
}: {
  incidentStatus: IncidentState | "";
  refreshDashboard: () => void;
  repairStatus: RepairState | "";
  roster: string;
  base: string;
  lang: keyof typeof copy;
  manager: boolean;
}) {
  const t = labels[lang],
    common = copy[lang],
    url = base + "work-orders/";
  const [source, setSource] = useState<number | null>(null);
  const [incident, setIncident] = useState<number | null>(null);
  const [filter, setFilter] = useState<number | null>(null);
  const [filtered, setFiltered] = useState(Boolean(repairStatus));
  const results = useRef<HTMLDivElement>(null);
  function showOrders(id: number | null) {
    setFiltered(false);
    setFilter(id);
    setPage(1);
    if (panel.current) panel.current.open = true;
    results.current?.focus();
  }
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDetailsElement>(null);
  const save = useReportPost(url);
  const orders = useQuery({
    queryKey: [url, page, filter, filtered, repairStatus, incidentStatus],
    enabled: open,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        url +
          "?page=" +
          page +
          (filtered
            ? "&repair_status=" +
              repairStatus +
              (incidentStatus ? "&incident_status=" + incidentStatus : "")
            : "") +
          (filter === null ? "" : "&incident_id=" + filter),
        {
          signal,
          cache: "no-store",
        },
      );
      if (!response.ok) throw Error();
      return response.json() as Promise<{
        results: Order[];
        next: string | null;
      }>;
    },
  });
  function link(id: number) {
    if (save.isPending) return;
    save.reset();
    setIncident(id);
    if (panel.current) {
      panel.current.open = true;
      panel.current.querySelector("select")?.focus();
    }
  }
  return (
    <>
      <AssetReports
        kind="inspections"
        url={base + "inspections/"}
        lang={lang}
        manager={manager}
      />
      <AssetReports
        kind="incidents"
        initialStatus={incidentStatus}
        refreshIncidents={refreshDashboard}
        url={base + "incidents/"}
        lang={lang}
        manager={manager}
        onRelated={showOrders}
        onOrder={link}
        source={source}
        clearSource={() => setSource(null)}
      />
      <details
        ref={panel}
        className="asset-reports work-orders"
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
              const body = JSON.stringify({
                ...Object.fromEntries(new FormData(form)),
                incident_id: incident,
              });
              save.mutate(body, {
                onSuccess: () => {
                  form.reset();
                  setIncident(null);
                  setFiltered(false);
                  refreshDashboard();
                  setFilter(null);
                  if (page === 1 && filter === null) void orders.refetch();
                  else setPage(1);
                },
              });
            }}
          >
            {incident !== null && (
              <div className="workspace-body">
                {t.source} #{incident}{" "}
                <button
                  type="button"
                  disabled={save.isPending}
                  onClick={() => {
                    setIncident(null);
                    save.reset();
                  }}
                >
                  {t.unlink}
                </button>
              </div>
            )}
            <label>
              {t.priority}
              <select
                name="priority"
                required
                disabled={save.isPending}
                defaultValue="routine"
              >
                <option value="routine">{t.routine}</option>
                <option value="urgent">{t.urgent}</option>
              </select>
            </label>
            <label>
              {t.instructions}
              <textarea
                name="instructions"
                maxLength={1000}
                rows={3}
                required
                disabled={save.isPending}
              />
              <small>{t.hint}</small>
            </label>
            <button className="primary" disabled={save.isPending}>
              {t.save}
            </button>
            {save.isError && (
              <p role="alert">
                {save.error.message === "400"
                  ? t.invalid
                  : save.error.message === "404"
                    ? t.missing
                    : common.error}
              </p>
            )}
            {save.isSuccess && <p role="status">{common.saved}</p>}
          </form>
        )}
        <div ref={results} tabIndex={-1} role="region" aria-label={t.title}>
          {(filtered || filter !== null) && (
            <p>
              {filtered && repairStatus
                ? progressLabels[lang][repairStatus]
                : t.source + " #" + filter}{" "}
              <button type="button" onClick={() => showOrders(null)}>
                {lang === "en"
                  ? "Show all work orders"
                  : "Onyesha maagizo yote ya kazi"}
              </button>
            </p>
          )}
          {orders.isError ? (
            <p role="alert">
              {common.error}{" "}
              <button onClick={() => void orders.refetch()}>
                {common.refresh}
              </button>
            </p>
          ) : orders.isPending ? (
            <p>{common.wait}</p>
          ) : orders.data.results.length ? (
            <ol>
              {orders.data.results.map((order) => (
                <li key={order.id}>
                  <strong>
                    #{order.id} · {t[order.priority]}
                  </strong>{" "}
                  · {new Date(order.created_at).toLocaleString(lang)}
                  {order.incident_id !== null && (
                    <p>
                      <button
                        type="button"
                        onClick={() => {
                          setSource(order.incident_id);
                          const reports =
                            panel.current?.parentElement?.querySelector<HTMLDetailsElement>(
                              "details.incidents",
                            );
                          if (reports) {
                            reports.open = true;
                            requestAnimationFrame(() => {
                              const target =
                                reports.querySelector<HTMLButtonElement>(
                                  ".all-reports",
                                );
                              target?.focus();
                              target?.scrollIntoView({ block: "center" });
                            });
                          }
                        }}
                      >
                        {t.source} #{order.incident_id}
                      </button>
                    </p>
                  )}
                  <p>{order.instructions}</p>
                  <Assignment
                    order={order}
                    manager={manager}
                    lang={lang}
                    url={url + order.id + "/assignments/"}
                    roster={roster}
                    refresh={() => orders.refetch()}
                  />
                  <Progress
                    url={url + order.id + "/repairs/"}
                    status={order.repair_status}
                    revision={order.repair_revision}
                    assignmentRevision={order.assignment_revision}
                    recorded={order.created_at}
                    lang={lang}
                    manager={manager}
                    refresh={() => {
                      refreshDashboard();
                      if (filtered && page > 1) setPage(1);
                      return orders.refetch();
                    }}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <p>{t.empty}</p>
          )}
          {page > 1 && (
            <button onClick={() => setPage(page - 1)}>{common.previous}</button>
          )}
          {orders.data?.next && (
            <button onClick={() => setPage(page + 1)}>{common.next}</button>
          )}
        </div>
      </details>
    </>
  );
}

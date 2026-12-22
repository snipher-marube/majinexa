import ToolPopover from "./ToolPopover";
import InstitutionalReport from "./InstitutionalReport";
import MaintenanceSummary from "./MaintenanceSummary";
import {
  progressLabels,
  type RepairState,
  type IncidentState,
} from "./Progress";
import Maintenance from "./Maintenance";
import {
  AssetFields,
  copy,
  status,
  type Asset,
  type Status,
  type Labels,
} from "./AssetFields";
import { DraftQueue } from "./DraftQueue";
import Boundaries, { type Area } from "./Boundaries";
import { useEffect, useRef, lazy, Suspense, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const AssetMap = lazy(() =>
  import("./AssetMap").catch(() => ({
    default: ({ lang }: { lang: "en" | "sw" }) => (
      <p role="alert">
        {lang === "en"
          ? "Map unavailable. Use the register below."
          : "Ramani haipatikani. Tumia rejista hapa chini."}
      </p>
    ),
  })),
);
const tools = ["inspections", "incidents", "work-orders"] as const;
type Tool = (typeof tools)[number];
const toolPaths = {
  inspections: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6",
  incidents: "M12 3 2 21h20L12 3Zm0 7v4m0 3v.5",
  "work-orders":
    "M4 7h16a1 1 0 0 1 1 1v12H3V8a1 1 0 0 1 1-1ZM8 7V4h8v3M3 12h18M8 11v3m8-3v3",
};
const shortcuts = {
  en: {
    label: "Asset activities",
    pick: "Choose an asset on this page",
    inspections: "Inspections",
    incidents: "Breakdowns",
    "work-orders": "Work orders",
    first: "Register the first asset to continue to",
    empty: "Choose a task to register your first asset and continue.",
    filtered: "Clear the area filter to choose an asset.",
  },
  sw: {
    label: "Shughuli za miundombinu",
    pick: "Chagua kifaa kwenye ukurasa huu",
    inspections: "Ukaguzi",
    incidents: "Hitilafu",
    "work-orders": "Maagizo ya kazi",
    first: "Sajili kifaa cha kwanza ili kuendelea na",
    empty: "Chagua kazi ili kusajili kifaa cha kwanza na kuendelea.",
    filtered: "Ondoa kichujio cha eneo ili kuchagua kifaa.",
  },
};
const noAssets: Asset[] = [];
type Page<T> = {
  publication_id?: string;
  repair_counts?: Record<RepairState, number>;
  mean_completion_seconds?: number | null;
  incident_counts?: Record<IncidentState, number>;
  status_counts?: Record<Status, number>;
  results: T[];
  count: number;
  next: string | null;
};
async function load<T>(path: string, signal: AbortSignal): Promise<Page<T>> {
  const res = await fetch(path, { signal, cache: "no-store" });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
function History({ url, t, lang }: { url: string; t: Labels; lang: string }) {
  const [page, set] = useState(1);
  const q = useQuery({
    queryKey: [url, page],
    queryFn: ({ signal }) =>
      load<{ status: Status; created_at: string }>(
        url + "?page=" + page,
        signal,
      ),
    gcTime: 0,
    retry: false,
  });
  return (
    <div>
      <h3>{t.history}</h3>
      {q.isError ? (
        t.error
      ) : q.isPending ? (
        t.wait
      ) : (
        <ol>
          {!q.data.results.length && (
            <li>
              {lang === "en"
                ? "No status changes yet."
                : "Hali haijabadilika bado."}
            </li>
          )}
          {q.data.results.map((e) => (
            <li key={e.created_at}>
              {t[e.status]} · {new Date(e.created_at).toLocaleString(lang)}
            </li>
          ))}
        </ol>
      )}
      {page > 1 && <button onClick={() => set(page - 1)}>{t.previous}</button>}
      {q.data?.next && <button onClick={() => set(page + 1)}>{t.next}</button>}
    </div>
  );
}
export default function Register({
  user,
  org,
  lang,
}: {
  user: string;
  org: { id: string; name: string; role: string };
  lang: keyof typeof copy;
}) {
  const t = copy[lang],
    manager = org.role === "manager";
  const base = "/api/v1/organizations/" + org.id + "/assets/";
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const nav = shortcuts[lang];
  const [destination, setDestination] = useState<Tool | null>(null);
  const [opened, open] = useState("");
  const [showMap, show] = useState(false);
  const [service, setService] = useState<Status | "">("");
  const [incident, setIncident] = useState<IncidentState | "">("");
  const [repair, setRepair] = useState<RepairState | "">("");
  const [bbox, setBounds] = useState("");
  const client = useQueryClient();
  function refreshAreas() {
    void client.invalidateQueries({ queryKey: [base + "boundaries/"] });
  }
  const [area, setArea] = useState<Area | null>(null);
  function filter(value: string) {
    setBounds(value);
    setPage(1);
    open("");
    save.reset();
  }
  function select(id: string) {
    open(id);
    if (repair || incident) {
      setDestination(repair ? "work-orders" : "incidents");
      return;
    }
    requestAnimationFrame(() =>
      document.getElementById("asset-" + id)?.focus(),
    );
  }
  const params = new URLSearchParams();
  if (area) params.set("unit", area.unit_id);
  if (repair) params.set("repair_status", repair);
  if (incident) params.set("incident_status", incident);
  if (service) params.set("status", service);
  if (bbox) params.set("bbox", bbox);
  const filters = params.toString();
  const q = useQuery({
    queryKey: [base, page, bbox, area?.unit_id, service, incident, repair],
    queryFn: ({ signal }) =>
      load<Asset>(
        base + "?page=" + page + (filters ? "&" + filters : ""),
        signal,
      ),
    gcTime: 0,
    retry: false,
    networkMode: "always",
  });
  const activeState = repair || incident;
  const reports = q.data?.incident_counts;
  const counts = q.data?.status_counts;
  const total = counts
    ? Object.values(counts).reduce((sum, n) => sum + n, 0)
    : undefined;
  const rows = q.isSuccess ? q.data.results : noAssets;
  const selected =
    rows.find((row) => row.id === opened) ??
    (rows.length === 1 ? rows[0] : undefined);
  const emptyStart =
    manager &&
    q.isSuccess &&
    !q.data.count &&
    !bbox &&
    !area &&
    !service &&
    !incident &&
    !repair;
  useEffect(() => {
    if (!destination || adding || !opened || !q.isSuccess) return;
    const panel = document
      .getElementById("asset-" + opened)
      ?.parentElement?.querySelector<HTMLDetailsElement>(
        "details." + destination,
      );
    if (panel) {
      panel.open = true;
      panel.querySelector("summary")?.focus();
      panel.scrollIntoView({ block: "start" });
    }
    if (panel || !q.isFetching) {
      const frame = requestAnimationFrame(() => setDestination(null));
      return () => cancelAnimationFrame(frame);
    }
  }, [adding, destination, opened, q.isSuccess, q.isFetching, rows]);
  function jump(tool: Tool) {
    if (save.isPending) return;
    save.reset();
    pending.current = null;
    if (emptyStart) {
      setDestination(tool);
      setAdding(true);
      return;
    }
    if (!selected) return;
    open(selected.id);
    setDestination(tool);
  }
  const pending = useRef<{ payload: string; key: string } | null>(null);
  const save = useMutation({
    networkMode: "always",
    mutationFn: async ({ form, id }: { form: FormData; id?: string }) => {
      const token = document.cookie
        .split("; ")
        .find((x) => x.startsWith("csrftoken="))
        ?.split("=")[1];
      if (!token) throw Error(t.error);
      const payload = JSON.stringify([base, id, Array.from(form.entries())]);
      if (pending.current?.payload !== payload)
        pending.current = { payload, key: crypto.randomUUID() };
      const operation = pending.current;
      const res = await fetch(id ? base + id + "/status/" : base, {
        method: id ? "PATCH" : "POST",
        headers: { "X-CSRFToken": token, "Idempotency-Key": operation.key },
        body: form,
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok || (res.status >= 400 && res.status < 500))
        pending.current = null;
      if (id && res.status === 409) {
        open("");
        await q.refetch();
        throw Error(t.conflict);
      }
      if (!res.ok) throw Error(res.status === 400 ? t.invalid : t.error);
      if (!id && destination) return ((await res.json()) as Asset).id;
    },
    onSuccess: async (createdId) => {
      refreshAreas();
      if (adding) {
        setRepair("");
        setIncident("");
        setService("");
        setBounds("");
        setArea(null);
      }
      setAdding(false);
      pending.current = null;
      open(createdId ?? "");
      setPage(1);
      await q.refetch();
    },
  });
  return (
    <section className="register">
      <div className="toolbar">
        <h1>{t.title}</h1>
        {!adding && (
          <InstitutionalReport
            key={area?.unit_id ?? "all"}
            base={base}
            area={area}
            lang={lang}
          />
        )}
        {manager && !adding && (
          <button
            className="primary focus-visible:underline"
            onClick={() => {
              save.reset();
              pending.current = null;
              setDestination(null);
              setAdding(true);
              open("");
            }}
          >
            ＋ {t.add}
          </button>
        )}
      </div>
      <div className="overview">
        {!adding && (counts || service || q.isPending) && (
          <section
            className="functionality"
            aria-labelledby="functionality-title"
          >
            <div>
              <h2 tabIndex={-1} id="functionality-title">
                {lang === "en" ? "Service status" : "Hali ya huduma"} ·{" "}
                {area && !bbox
                  ? area.name
                  : area || bbox
                    ? lang === "en"
                      ? "Selected area"
                      : "Eneo lililochaguliwa"
                    : org.name}
              </h2>
              <button
                aria-controls="area-comparison"
                type="button"
                onClick={() => {
                  const panel =
                    document.querySelector<HTMLDetailsElement>(
                      "#area-comparison",
                    );
                  if (panel) {
                    panel.open = true;
                    panel.querySelector("summary")?.focus();
                    panel.scrollIntoView({ block: "start" });
                  }
                }}
              >
                {lang === "en" ? "Compare areas" : "Linganisha maeneo"}
              </button>
              <button
                type="button"
                aria-pressed={!service}
                disabled={save.isPending}
                onClick={() => {
                  if (!service) return;
                  setService("");
                  filter(bbox);
                }}
              >
                {lang === "en" ? "All statuses" : "Hali zote"} {total ?? ""}
              </button>
            </div>
            <div className="indicators" aria-busy={q.isPending}>
              {(["working", "limited", "down", "unknown"] as const).map(
                (key) => {
                  const share = total && counts ? counts[key] / total : 0;
                  return (
                    <button
                      type="button"
                      key={key}
                      className={key}
                      disabled={save.isPending}
                      aria-pressed={service === key}
                      onClick={() => {
                        if (service === key) return;
                        setService(key);
                        filter(bbox);
                      }}
                    >
                      <span>{t[key]}</span>
                      <strong>{counts?.[key] ?? "…"}</strong>{" "}
                      {total
                        ? new Intl.NumberFormat(lang, {
                            style: "percent",
                            maximumFractionDigits: 1,
                          }).format(share)
                        : "—"}
                      <span className="track" aria-hidden="true">
                        <span style={{ width: share * 100 + "%" }} />
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          </section>
        )}
        {!adding && (reports || incident || q.isPending) && (
          <section
            className="dashboard-summary"
            aria-labelledby="incident-heading"
          >
            <h2 id="incident-heading">
              {lang === "en" ? "Incident reports" : "Taarifa za hitilafu"} ·{" "}
              {reports
                ? Object.values(reports).reduce((sum, n) => sum + n, 0)
                : "—"}
            </h2>
            <div className="indicators" aria-busy={q.isPending}>
              {(["reported", "in_progress", "resolved", ""] as const).map(
                (state) => (
                  <button
                    type="button"
                    key={state}
                    disabled={save.isPending}
                    aria-pressed={incident === state}
                    onClick={() => {
                      if (incident === state) return;
                      setIncident(state);
                      filter(bbox);
                    }}
                  >
                    {state ? (
                      <>
                        {progressLabels[lang][state]}{" "}
                        <b>{reports?.[state] ?? "—"}</b>
                      </>
                    ) : lang === "en" ? (
                      "Any incident status"
                    ) : (
                      "Hali yoyote ya hitilafu"
                    )}
                  </button>
                ),
              )}
            </div>
          </section>
        )}
        {!adding && (q.data?.repair_counts || repair || q.isPending) && (
          <MaintenanceSummary
            counts={q.data?.repair_counts}
            seconds={q.data?.mean_completion_seconds}
            lang={lang}
            selected={repair}
            disabled={save.isPending}
            choose={(state) => {
              if (state !== repair) {
                setRepair(state);
                filter(bbox);
              }
            }}
          />
        )}
      </div>
      {!adding && (
        <nav className="asset-tools" aria-label={nav.label}>
          {rows.length > 0 && (
            <select
              aria-label={nav.pick}
              value={selected?.id ?? ""}
              disabled={save.isPending}
              onChange={(e) => {
                open(e.target.value);
                save.reset();
                pending.current = null;
              }}
            >
              <option value="" disabled>
                {nav.pick}
              </option>
              {rows.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.code} · {row.name}
                </option>
              ))}
            </select>
          )}
          {tools.map((tool) => (
            <button
              key={tool}
              disabled={save.isPending || (!selected && !emptyStart)}
              onClick={() => jump(tool)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d={toolPaths[tool]} />
              </svg>
              {nav[tool]}
            </button>
          ))}
          {emptyStart && <p>{nav.empty}</p>}
          {!rows.length &&
            !service &&
            !incident &&
            !repair &&
            (bbox || area) &&
            q.isSuccess && <p>{nav.filtered}</p>}
        </nav>
      )}
      {manager && !adding && (
        <DraftQueue
          key={user + "/" + org.id}
          target={
            selected ? { assetId: selected.id, code: selected.code } : undefined
          }
          user={user}
          org={org}
          lang={lang}
          refresh={(assetId, endpoint) => {
            if (assetId) {
              void client.invalidateQueries({
                queryKey: [base + assetId + "/" + endpoint + "/"],
              });
              if (endpoint === "incidents") void q.refetch();
              return;
            }
            setPage(1);
            refreshAreas();
            void q.refetch();
          }}
        />
      )}
      {!adding && (
        <>
          <div className="actions map-tools">
            <button
              className="map-toggle"
              aria-expanded={showMap}
              onClick={() => show(!showMap)}
            >
              {showMap ? t.hide : t.map}
            </button>
            <ToolPopover tool="area" lang={lang} title={t.area}>
              <form
                key={bbox}
                onSubmit={(e) => {
                  e.preventDefault();
                  filter(
                    String(new FormData(e.currentTarget).get("bbox")).trim(),
                  );
                  e.currentTarget
                    .closest<HTMLElement>("[popover]")
                    ?.hidePopover();
                }}
              >
                <label>
                  {t.bounds}
                  <input
                    name="bbox"
                    required
                    defaultValue={bbox}
                    placeholder="34,-4,42,5"
                  />
                </label>
                <button className="primary">{t.apply}</button>
              </form>
            </ToolPopover>
            {bbox && <button onClick={() => filter("")}>{t.clear}</button>}
            <Boundaries
              base={base}
              manager={manager}
              lang={lang}
              area={area}
              onChange={(next, compare) => {
                if (compare) {
                  setService("");
                  setRepair("");
                  setIncident("");
                }
                setArea(next);
                filter("");
              }}
            />
            {manager && q.isSuccess && (
              <ToolPopover
                tool="asset-export"
                lang={lang}
                title={lang === "en" ? "Export assets" : "Pakua vifaa"}
              >
                <p>
                  {lang === "en"
                    ? "All matching assets across all pages. Files contain exact coordinates. Share only with authorized recipients."
                    : "Vifaa vyote vinavyolingana kwenye kurasa zote. Faili zina viwianishi kamili. Shiriki na walioidhinishwa pekee."}
                </p>
                <div className="actions">
                  {(["csv", "geojson"] as const).map((extension) => (
                    <a
                      key={extension}
                      href={
                        base +
                        "export/" +
                        extension +
                        "/" +
                        (filters ? "?" + filters : "")
                      }
                      download={"majinexa-assets." + extension}
                    >
                      {lang === "en" ? "Assets" : "Vifaa"} ·{" "}
                      {extension === "csv" ? "CSV" : "GeoJSON"} ({q.data.count})
                    </a>
                  ))}
                </div>
                <p>
                  {lang === "en"
                    ? "Private transfer · All areas and maintenance history, including precise locations and notes. Filters do not apply."
                    : "Uhamisho wa faragha · Maeneo yote na historia ya matengenezo, pamoja na viwianishi kamili na maelezo. Vichujio havitumiki."}
                </p>
                <a href={base + "portable/"} download>
                  {lang === "en"
                    ? "Organization records · ZIP"
                    : "Rekodi za taasisi · ZIP"}
                </a>
                <p>
                  {lang === "en"
                    ? "Open data · Organization-wide status counts, independent of filters."
                    : "Data huria · Jumla kwa hali katika taasisi nzima, bila vichujio."}
                </p>
                {q.data.publication_id ? (
                  <a
                    href={base + "publications/" + q.data.publication_id + "/"}
                    download
                  >
                    {lang === "en"
                      ? "Approved summary · JSON"
                      : "Muhtasari ulioidhinishwa · JSON"}
                  </a>
                ) : (
                  <p>
                    {lang === "en"
                      ? "No summary approved for release."
                      : "Hakuna muhtasari ulioidhinishwa kutolewa."}
                  </p>
                )}
              </ToolPopover>
            )}
          </div>
          {bbox && (
            <p>
              {t.active} <code>{bbox}</code>
            </p>
          )}
          {showMap && (
            <Suspense fallback={<p>{t.wait}</p>}>
              <AssetMap
                boundary={area?.geometry}
                assets={q.isSuccess ? q.data.results : noAssets}
                lang={lang}
                select={select}
                filter={filter}
              />
            </Suspense>
          )}
        </>
      )}
      {adding && manager && (
        <form
          className="assetform"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ form: new FormData(e.currentTarget) });
          }}
        >
          {destination && (
            <p className="workspace-body">
              {nav.first} · {nav[destination]}
            </p>
          )}
          <AssetFields t={t} />
          <div className="actions">
            <button className="primary" disabled={save.isPending}>
              {t.add}
            </button>
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => {
                setDestination(null);
                setAdding(false);
                pending.current = null;
                save.reset();
              }}
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}
      {save.isError && (
        <p role="alert">
          {save.error.message === t.conflict
            ? t.conflict
            : save.error.message === t.invalid
              ? t.invalid
              : t.error}
        </p>
      )}
      {save.isSuccess && <p role="status">{t.saved}</p>}
      {q.isPending ? (
        <p>{t.wait}</p>
      ) : q.isError ? (
        <p role="alert">{q.error.message === "400" ? t.badBounds : t.error}</p>
      ) : (
        <>
          {!q.data.count && !adding && (
            <div className="empty">
              <svg
                width="64"
                height="60"
                aria-hidden="true"
                viewBox="0 0 64 60"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M9 48h46M19 48V22h10v26M13 22h32v8h-7v-3H29M24 22V11l-17 5M24 11l12-4M40 39q4-9 8 0a4 4 0 1 1-8 0Z" />
              </svg>
              <h2>
                {repair || incident || service
                  ? (lang === "en"
                      ? "No matching assets"
                      : "Hakuna vifaa vinavyolingana") +
                    " · " +
                    (activeState
                      ? progressLabels[lang][activeState]
                      : service && t[service])
                  : bbox || area
                    ? t.none
                    : t.empty}
              </h2>
              {manager &&
                !service &&
                !incident &&
                !repair &&
                !bbox &&
                !area && <p>{t.first}</p>}
            </div>
          )}
          {q.data.count > 0 && (
            <>
              <div className="row headings">
                <span>{t.name}</span>
                <span>{t.kind}</span>
                <span>{t.operator}</span>
                <span>{t.status}</span>
              </div>
              {q.data.results.map((a) => (
                <div key={a.id}>
                  <button
                    className="row record"
                    id={"asset-" + a.id}
                    aria-expanded={opened === a.id}
                    disabled={adding || save.isPending}
                    onClick={() => {
                      pending.current = null;
                      if ((repair || incident) && opened !== a.id)
                        setDestination(repair ? "work-orders" : "incidents");
                      open(opened === a.id ? "" : a.id);
                      save.reset();
                    }}
                  >
                    <span>
                      <strong>{a.name}</strong>
                      <code>{a.code}</code>
                    </span>
                    <span>{t[a.kind]}</span>
                    <span>
                      <span className="mobile-label">{t.operator} · </span>
                      {a.operator}
                    </span>
                    <span className={a.status}>{t[a.status]}</span>
                  </button>
                  {opened === a.id && (
                    <div className="detail">
                      <div>
                        <h3>{t.details}</h3>
                        <p>
                          {t.owner} · {a.owner}
                        </p>
                        <code>
                          {a.latitude}, {a.longitude}
                        </code>
                      </div>
                      <History
                        url={base + a.id + "/history/"}
                        t={t}
                        lang={lang}
                      />
                      {manager && (
                        <form
                          key={a.updated_at}
                          onSubmit={(e) => {
                            e.preventDefault();
                            save.mutate({
                              form: new FormData(e.currentTarget),
                              id: a.id,
                            });
                          }}
                        >
                          <input
                            type="hidden"
                            name="expected_updated_at"
                            value={a.updated_at}
                          />
                          {status(t, a.status)}
                          <button className="primary" disabled={save.isPending}>
                            {t.save}
                          </button>
                        </form>
                      )}
                      <Maintenance
                        incidentStatus={incident}
                        repairStatus={repair}
                        refreshDashboard={() => {
                          if (
                            (repair || incident) &&
                            page > 1 &&
                            rows.length === 1
                          )
                            setPage(1);
                          else void q.refetch();
                        }}
                        roster={
                          "/api/v1/organizations/" + org.id + "/memberships/"
                        }
                        base={base + a.id + "/"}
                        lang={lang}
                        manager={manager}
                      />
                      <button
                        className="return-record"
                        type="button"
                        onClick={() => {
                          const row = document.getElementById("asset-" + a.id);
                          row?.focus({ preventScroll: true });
                          row?.scrollIntoView({ block: "start" });
                        }}
                      >
                        {lang === "en" ? "Back to asset" : "Rudi kwenye kituo"}{" "}
                        · {a.code} ↑
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </>
      )}
      <div className="actions">
        {q.isSuccess && (
          <span aria-live="polite">
            {q.data.count} {t.count} {service && " · " + t[service]}{" "}
            {incident && " · " + progressLabels[lang][incident]}{" "}
            {repair && " · " + progressLabels[lang][repair]}
          </span>
        )}
        <button
          onClick={() => {
            refreshAreas();
            void q.refetch();
          }}
        >
          {t.refresh}
        </button>
        {page > 1 && (
          <button onClick={() => setPage(page - 1)}>{t.previous}</button>
        )}
        {q.data?.next && (
          <button onClick={() => setPage(page + 1)}>{t.next}</button>
        )}
      </div>
    </section>
  );
}

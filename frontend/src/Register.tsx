import Boundaries, { type Area } from "./Boundaries";
import { useRef, lazy, Suspense, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";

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
const noAssets: Asset[] = [];
const copy = {
  en: {
    title: "Water assets",
    map: "Show map",
    hide: "Hide map",
    area: "Filter by coordinates",
    clear: "Clear area",
    apply: "Apply area",
    bounds: "West, south, east, north in decimal degrees",
    none: "No assets in this area",
    active: "Area filter",
    badBounds: "Check your coordinates and try again.",
    add: "Register asset",
    name: "Asset name",
    code: "Asset code",
    kind: "Type",
    operator: "Operator",
    owner: "Owner",
    latitude: "Latitude",
    longitude: "Longitude",
    status: "Status",
    working: "Operational",
    limited: "Limited service",
    down: "Out of service",
    unknown: "Unknown",
    borehole: "Borehole",
    well: "Well",
    spring: "Spring",
    tank: "Tank",
    tap: "Public tap",
    other: "Other",
    cancel: "Cancel",
    history: "Status history",
    save: "Save status",
    empty: "No water assets registered",
    first:
      "Register a water point or storage tank to start tracking its condition.",
    wait: "Loading…",
    error: "Could not reach the register. Check your connection and access.",
    invalid:
      "Check the fields and use a unique code with letters, numbers, dots, hyphens or underscores.",
    next: "Next",
    previous: "Previous",
    refresh: "Refresh",
    saved: "Saved",
    count: "registered",
    details: "Details",
  },
  sw: {
    title: "Miundombinu ya maji",
    map: "Onyesha ramani",
    hide: "Ficha ramani",
    area: "Chuja kwa viwianishi",
    clear: "Ondoa kichujio",
    apply: "Tumia eneo",
    bounds: "Magharibi, kusini, mashariki, kaskazini kwa digrii desimali",
    none: "Hakuna vifaa katika eneo hili",
    active: "Eneo lililochaguliwa",
    badBounds: "Kagua viwianishi na ujaribu tena.",
    add: "Sajili kifaa",
    name: "Jina la kifaa",
    code: "Msimbo",
    kind: "Aina",
    operator: "Mwendeshaji",
    owner: "Mmiliki",
    latitude: "Latitudo",
    longitude: "Longitudo",
    status: "Hali",
    working: "Inafanya kazi",
    limited: "Huduma finyu",
    down: "Haifanyi kazi",
    unknown: "Haijulikani",
    borehole: "Kisima kirefu",
    well: "Kisima",
    spring: "Chemchemi",
    tank: "Tangi",
    tap: "Bomba la umma",
    other: "Nyingine",
    cancel: "Ghairi",
    history: "Historia ya hali",
    save: "Hifadhi hali",
    empty: "Hakuna vifaa vilivyosajiliwa",
    first: "Sajili chanzo cha maji au tangi ili kufuatilia hali yake.",
    wait: "Inapakia…",
    error: "Imeshindikana kufikia rejista. Kagua muunganisho na ruhusa zako.",
    invalid:
      "Kagua taarifa na utumie msimbo wa kipekee wenye herufi, nambari, nukta au vistari.",
    next: "Endelea",
    previous: "Rudi",
    refresh: "Pakia tena",
    saved: "Imehifadhiwa",
    count: "vilivyosajiliwa",
    details: "Maelezo",
  },
};
const states = ["unknown", "working", "limited", "down"] as const;
const kinds = ["borehole", "well", "spring", "tap", "tank", "other"] as const;
type Status = (typeof states)[number];
export type Asset = {
  id: string;
  name: string;
  code: string;
  owner: string;
  operator: string;
  latitude: number;
  longitude: number;
  status: Status;
  kind: (typeof kinds)[number];
};
type Labels = typeof copy.en;
type Page<T> = { results: T[]; count: number; next: string | null };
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
  org,
  lang,
}: {
  org: { id: string; role: string };
  lang: keyof typeof copy;
}) {
  const t = copy[lang],
    manager = org.role === "manager";
  const base = "/api/v1/organizations/" + org.id + "/assets/";
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [opened, open] = useState("");
  const [showMap, show] = useState(false);
  const [bbox, setBounds] = useState("");
  const [area, setArea] = useState<Area | null>(null);
  function filter(value: string) {
    setBounds(value);
    setPage(1);
    open("");
    save.reset();
  }
  function select(id: string) {
    open(id);
    requestAnimationFrame(() =>
      document.getElementById("asset-" + id)?.focus(),
    );
  }
  const q = useQuery({
    queryKey: [base, page, bbox, area?.unit_id],
    queryFn: ({ signal }) =>
      load<Asset>(
        base +
          "?page=" +
          page +
          (area ? "&unit=" + area.unit_id : "") +
          (bbox ? "&bbox=" + encodeURIComponent(bbox) : ""),
        signal,
      ),
    gcTime: 0,
    retry: false,
    networkMode: "always",
  });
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
      if (!res.ok) throw Error(res.status === 400 ? t.invalid : t.error);
    },
    onSuccess: async () => {
      if (adding) {
        setBounds("");
        setArea(null);
      }
      setAdding(false);
      pending.current = null;
      open("");
      setPage(1);
      await q.refetch();
    },
  });
  function status(value: Status) {
    return (
      <label>
        {t.status}
        <select name="status" defaultValue={value}>
          {states.map((s) => (
            <option key={s} value={s}>
              {t[s]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section className="register">
      <div className="toolbar">
        <h1>{t.title}</h1>
        {manager && !adding && (
          <button
            className="primary focus-visible:underline"
            onClick={() => {
              save.reset();
              pending.current = null;
              setAdding(true);
              open("");
            }}
          >
            ＋ {t.add}
          </button>
        )}
      </div>
      {!adding && (
        <>
          <div className="actions">
            <button
              className="map-toggle"
              aria-expanded={showMap}
              onClick={() => show(!showMap)}
            >
              {showMap ? t.hide : t.map}
            </button>
            <details className="area">
              <summary>{t.area}</summary>
              <form
                key={bbox}
                onSubmit={(e) => {
                  e.preventDefault();
                  filter(
                    String(new FormData(e.currentTarget).get("bbox")).trim(),
                  );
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
                <button>{t.apply}</button>
              </form>
            </details>
            {bbox && <button onClick={() => filter("")}>{t.clear}</button>}
          </div>
          <Boundaries
            base={base}
            manager={manager}
            lang={lang}
            area={area}
            onChange={(next) => {
              setArea(next);
              filter("");
            }}
          />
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
          {(["name", "code", "owner", "operator"] as const).map((f) => (
            <label key={f}>
              {t[f]}
              <input
                required
                name={f}
                maxLength={f === "code" ? 48 : 120}
                pattern={
                  f === "code" ? "[a-zA-Z0-9][a-zA-Z0-9._\\-]*" : undefined
                }
              />
            </label>
          ))}
          <label>
            {t.kind}
            <select name="kind">
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {t[k]}
                </option>
              ))}
            </select>
          </label>
          {status("unknown")}
          {(["latitude", "longitude"] as const).map((f, i) => (
            <label key={f}>
              {t[f]}
              <input
                type="number"
                name={f}
                required
                step="any"
                min={i ? -180 : -90}
                max={i ? 180 : 90}
              />
            </label>
          ))}
          <div className="actions">
            <button className="primary" disabled={save.isPending}>
              {t.add}
            </button>
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => {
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
          {save.error.message === t.invalid ? t.invalid : t.error}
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
              <h2>{bbox || area ? t.none : t.empty}</h2>
              {manager && !bbox && !area && <p>{t.first}</p>}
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
                      open(opened === a.id ? "" : a.id);
                      save.reset();
                    }}
                  >
                    <span>
                      <strong>{a.name}</strong>
                      <code>{a.code}</code>
                    </span>
                    <span>{t[a.kind]}</span>
                    <span>{a.operator}</span>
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
                          onSubmit={(e) => {
                            e.preventDefault();
                            save.mutate({
                              form: new FormData(e.currentTarget),
                              id: a.id,
                            });
                          }}
                        >
                          {status(a.status)}
                          <button className="primary" disabled={save.isPending}>
                            {t.save}
                          </button>
                        </form>
                      )}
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
          <span>
            {q.data.count} {t.count}
          </span>
        )}
        <button onClick={() => void q.refetch()}>{t.refresh}</button>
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

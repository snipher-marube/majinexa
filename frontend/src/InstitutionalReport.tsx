import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { createPortal } from "react-dom";
import type { Area } from "./Boundaries";

const labels = {
  en: {
    title: "Institutional report",
    start: "From",
    end: "Through",
    scope: "Coverage",
    all: "Entire organization",
    run: "Generate report",
    close: "Close",
    print: "Print report",
    busy: "Generating…",
    failed:
      "Could not generate the report. Check dates, connection and access.",
    hint: "Both dates are inclusive in UTC. Only the selected coverage applies. Register filters are ignored.",
    generated: "Generated",
    note: "Activity uses recording dates. Resolutions and completions count each record once in the period, including work opened earlier or reopened later.",
    inspections: "Inspections recorded",
    incidents: "Breakdowns reported",
    resolved: "Incidents resolved",
    orders: "Work orders created",
    completed: "Work orders completed",
  },
  sw: {
    title: "Ripoti ya taasisi",
    start: "Kuanzia",
    end: "Hadi",
    scope: "Eneo",
    all: "Taasisi nzima",
    run: "Tengeneza ripoti",
    close: "Funga",
    print: "Chapisha ripoti",
    busy: "Inatayarishwa…",
    failed:
      "Ripoti haikuweza kutayarishwa. Kagua tarehe, muunganisho na ruhusa.",
    hint: "Tarehe zote mbili zinajumuishwa kwa saa za UTC. Eneo ulilochagua pekee linatumika. Vichujio vya rejista havitumiki.",
    generated: "Imetayarishwa",
    note: "Hesabu zinatumia tarehe za kurekodi. Kila hitilafu iliyotatuliwa au agizo lililokamilika huhesabiwa mara moja katika kipindi hiki, hata kama lilifunguliwa awali au lilifunguliwa tena baadaye.",
    inspections: "Ukaguzi uliorekodiwa",
    incidents: "Hitilafu zilizoripotiwa",
    resolved: "Hitilafu zilizotatuliwa",
    orders: "Maagizo ya kazi yaliyoundwa",
    completed: "Maagizo ya kazi yaliyokamilika",
  },
};
const metrics = [
  "inspections",
  "incidents",
  "resolved",
  "orders",
  "completed",
] as const;
type Report = Record<(typeof metrics)[number], number> & {
  organization: string;
  area: string | null;
  start: string;
  end: string;
  generated_at: string;
};

function focusReport(article: HTMLElement | null) {
  article?.focus();
}

export default function InstitutionalReport({
  base,
  area,
  lang,
}: {
  base: string;
  area: Area | null;
  lang: keyof typeof labels;
}) {
  const t = labels[lang];
  const dialog = useRef<HTMLDialogElement>(null);
  const today = new Date().toISOString().slice(0, 10);
  const report = useMutation({
    gcTime: 0,
    networkMode: "always",
    mutationFn: async (params: URLSearchParams): Promise<Report> => {
      const res = await fetch(base + "report/?" + params, {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw Error();
      return res.json();
    },
  });
  const data = report.data;
  return (
    <>
      <button
        type="button"
        className="map-toggle"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {t.title}
      </button>
      {createPortal(
        <dialog
          className="report-sheet"
          aria-labelledby="report-title"
          ref={dialog}
          onClose={() => report.reset()}
        >
          <header>
            <h2 id="report-title">{t.title}</h2>
            <button type="button" onClick={() => dialog.current?.close()}>
              {t.close}
            </button>
          </header>
          <form
            onChange={() => report.reset()}
            onSubmit={(event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              const params = new URLSearchParams({
                start: String(fields.get("start")),
                end: String(fields.get("end")),
              });
              if (fields.get("unit"))
                params.set("unit", String(fields.get("unit")));
              report.mutate(params);
            }}
          >
            <fieldset disabled={report.isPending}>
              {area && (
                <label>
                  {t.scope}
                  <select name="unit" defaultValue={area.unit_id}>
                    <option value={area.unit_id}>
                      {area.code} · {area.name}
                    </option>
                    <option value="">{t.all}</option>
                  </select>
                </label>
              )}
              {!area && <strong>{t.all}</strong>}
              <div className="report-dates">
                <label>
                  {t.start}
                  <input
                    name="start"
                    type="date"
                    required
                    max={today}
                    defaultValue={today.slice(0, 8) + "01"}
                  />
                </label>
                <label>
                  {t.end}
                  <input
                    name="end"
                    type="date"
                    required
                    max={today}
                    defaultValue={today}
                  />
                </label>
              </div>
              <p>{t.hint}</p>
              <button className="primary">
                {report.isPending ? t.busy : t.run}
              </button>
            </fieldset>
          </form>
          {report.isError && <p role="alert">{t.failed}</p>}
          {data && (
            <article ref={focusReport} tabIndex={-1} aria-live="polite">
              <h3>
                {data.organization} · {data.area ?? t.all}
              </h3>
              <p>
                {data.start} – {data.end} UTC
              </p>
              <dl>
                {metrics.map((key) => (
                  <div key={key}>
                    <dt>{t[key]}</dt>
                    <dd>{data[key].toLocaleString(lang)}</dd>
                  </div>
                ))}
              </dl>
              <p>{t.note}</p>
              <p>
                MajiNexa · {t.generated}{" "}
                {new Date(data.generated_at)
                  .toISOString()
                  .slice(0, 19)
                  .replace("T", " ")}{" "}
                UTC
              </p>
              <button
                type="button"
                className="map-toggle"
                onClick={() => window.print()}
              >
                {t.print}
              </button>
            </article>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}

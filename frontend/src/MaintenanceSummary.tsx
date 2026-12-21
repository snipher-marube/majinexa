import { progressLabels, type RepairState } from "./Progress";

export default function MaintenanceSummary({
  counts,
  seconds,
  lang,
  selected,
  disabled,
  choose,
}: {
  counts?: Record<RepairState, number>;
  seconds?: number | null;
  lang: "en" | "sw";
  selected: RepairState | "";
  disabled: boolean;
  choose: (state: RepairState | "") => void;
}) {
  const total = counts
    ? Object.values(counts).reduce((sum, value) => sum + value, 0)
    : 0;
  const rate =
    counts && total
      ? new Intl.NumberFormat(lang, {
          style: "percent",
          maximumFractionDigits: 1,
        }).format(counts.completed / total)
      : "—";
  const elapsed =
    seconds == null
      ? "—"
      : seconds < 60
        ? "< 1 min"
        : new Intl.NumberFormat(lang, {
            style: "unit",
            unit: seconds < 3600 ? "minute" : "hour",
            maximumFractionDigits: 1,
          }).format(seconds < 3600 ? seconds / 60 : seconds / 3600);
  return (
    <section
      className="dashboard-summary"
      aria-labelledby="maintenance-heading"
    >
      <div className="performance">
        <h2 id="maintenance-heading">
          {lang === "en" ? "Maintenance" : "Matengenezo"} ·{" "}
          {counts ? total : "—"}
        </h2>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={!selected}
          onClick={() => choose("")}
        >
          {lang === "en" ? "All repair states" : "Hali yoyote ya matengenezo"}
        </button>
      </div>
      <p>
        {lang === "en" ? "Open" : "Bado wazi"}{" "}
        <b>{counts ? total - counts.completed : "—"}</b> ·{" "}
        {lang === "en" ? "Completed" : "Imekamilika"} <b>{rate}</b> ·{" "}
        {lang === "en"
          ? "Average time to completion"
          : "Wastani wa muda wa kukamilisha"}{" "}
        <b>{elapsed}</b>
      </p>
      <div className="indicators" aria-busy={!counts}>
        {(["requested", "in_progress", "blocked", "completed"] as const).map(
          (state) => (
            <button
              type="button"
              key={state}
              disabled={disabled}
              aria-pressed={selected === state}
              onClick={() => choose(state)}
            >
              {progressLabels[lang][state]} <b>{counts?.[state] ?? "—"}</b>
            </button>
          ),
        )}
      </div>
    </section>
  );
}

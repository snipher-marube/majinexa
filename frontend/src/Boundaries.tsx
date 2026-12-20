import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";

type Unit = {
  unit_id: string;
  name: string;
  code: string;
  source: string;
  level: string;
};
export type Geometry = { type: "MultiPolygon"; coordinates: number[][][][] };
export type Area = Unit & { geometry: Geometry };
const labels = {
  en: {
    title: "Administrative boundaries",
    all: "All areas",
    choose: "Select boundary",
    download: "Download GeoJSON",
    upload: "Import boundaries",
    hint: "GeoJSON FeatureCollection up to 1 MB and 50 polygons. Each feature needs code, name, level and source. Existing boundaries cannot be overwritten.",
    error: "Check the file, unit codes and your permissions.",
    done: "Boundaries imported.",
    back: "Previous",
    next: "Next",
    failed: "Could not load boundaries.",
    source: "Source",
  },
  sw: {
    title: "Mipaka ya kiutawala",
    all: "Maeneo yote",
    choose: "Chagua mpaka",
    download: "Pakua GeoJSON",
    upload: "Ingiza mipaka",
    hint: "GeoJSON FeatureCollection hadi MB 1 na maeneo 50. Kila eneo linahitaji code, name, level na source. Mipaka iliyopo haiwezi kubadilishwa.",
    error: "Kagua faili, misimbo na ruhusa zako.",
    done: "Mipaka imeingizwa.",
    back: "Rudi",
    next: "Endelea",
    failed: "Imeshindikana kupakia mipaka.",
    source: "Chanzo",
  },
};
export default function Boundaries({
  base,
  manager,
  lang,
  area,
  onChange,
}: {
  base: string;
  manager: boolean;
  lang: keyof typeof labels;
  area: Area | null;
  onChange: (area: Area | null) => void;
}) {
  const t = labels[lang];
  const url = base + "boundaries/";
  const [page, setPage] = useState(1);
  const [expanded, expand] = useState(false);
  const q = useQuery<{ results: Unit[]; next: string | null }>({
    queryKey: [url, page],
    enabled: expanded,
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const res = await fetch(url + "?page=" + page, {
        cache: "no-store",
        signal,
      });
      if (!res.ok) throw Error();
      return res.json();
    },
  });
  const choose = useMutation({
    networkMode: "always",
    mutationFn: async (unit: Unit) => {
      const res = await fetch(url + unit.unit_id + "/", {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw Error();
      const file = await res.json();
      return { ...unit, geometry: file.features[0].geometry };
    },
    onSuccess: onChange,
  });
  const download = useMutation({
    networkMode: "always",
    mutationFn: async (unit: Unit) => {
      const response = await fetch(url + unit.unit_id + "/", {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error();
      const file = await response.json();
      if (file.type !== "FeatureCollection") throw Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(file)], { type: "application/geo+json" }),
      );
      link.download = unit.code.replace(/[^a-zA-Z0-9._-]/g, "_") + ".geojson";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    },
  });
  const upload = useMutation({
    networkMode: "always",
    mutationFn: async (file: File) => {
      const token = document.cookie
        .split("; ")
        .find((c) => c.startsWith("csrftoken="))
        ?.split("=")[1];
      if (!token || file.size > 1000000 || !file.size) throw Error();
      const res = await fetch(url, {
        method: "POST",
        body: file,
        headers: {
          "X-CSRFToken": token,
          "Content-Type": "application/geo+json",
        },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw Error();
    },
    onSuccess: async () => {
      setPage(1);
      await q.refetch();
    },
  });
  return (
    <div className="boundaries">
      <details open={expanded} onToggle={(e) => expand(e.currentTarget.open)}>
        <summary className="focus-visible:underline">{t.title}</summary>
        {q.isSuccess && (
          <div className="actions">
            <label>
              {t.choose}
              <select
                disabled={choose.isPending}
                value={area?.unit_id ?? ""}
                onChange={(e) => {
                  const next = q.data.results.find(
                    (u) => u.unit_id === e.target.value,
                  );
                  if (next) choose.mutate(next);
                  else onChange(null);
                }}
              >
                <option value="">{t.all}</option>
                {area &&
                  !q.data.results.some((u) => u.unit_id === area.unit_id) && (
                    <option value={area.unit_id}>{area.name}</option>
                  )}
                {q.data.results.map((u) => (
                  <option key={u.unit_id} value={u.unit_id}>
                    {u.code} · {u.name} ({u.level})
                  </option>
                ))}
              </select>
            </label>
            {page > 1 && (
              <button onClick={() => setPage(page - 1)}>{t.back}</button>
            )}
            {q.data.next && (
              <button onClick={() => setPage(page + 1)}>{t.next}</button>
            )}
          </div>
        )}
        {(q.isError || choose.isError) && <p role="alert">{t.failed}</p>}
        {manager && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const file = new FormData(form).get("file");
              if (file instanceof File)
                upload.mutate(file, { onSuccess: () => form.reset() });
            }}
          >
            <p>{t.hint}</p>
            <div className="actions">
              <input
                type="file"
                name="file"
                required
                aria-label="GeoJSON"
                accept=".json,.geojson"
              />
              <button className="primary" disabled={upload.isPending}>
                {t.upload}
              </button>
            </div>
            {upload.isError && <p role="alert">{t.error}</p>}
            {upload.isSuccess && <p role="status">{t.done}</p>}
          </form>
        )}
      </details>
      {area && (
        <div className="actions">
          <strong>{area.name}</strong>
          <span>
            {t.source} · {area.source}
          </span>
          {manager && (
            <button
              disabled={download.isPending}
              onClick={() => download.mutate(area)}
            >
              {t.download}
            </button>
          )}
          {download.isError && <p role="alert">{t.failed}</p>}
          <button disabled={choose.isPending} onClick={() => onChange(null)}>
            {t.all}
          </button>
        </div>
      )}
    </div>
  );
}

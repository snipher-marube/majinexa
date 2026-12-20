import type { Geometry } from "./Boundaries";
import { useEffect, useRef, useState } from "react";
import {
  Map,
  Marker,
  NavigationControl,
  ScaleControl,
  LngLatBounds,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Asset } from "./AssetFields";

const tiles = import.meta.env.VITE_TILE_URL as string | undefined;
const text = {
  en: {
    name: "Asset locations",
    apply: "Search this area",
    unavailable: "Map unavailable. Use the register below.",
    note: "Markers show this page. Select a code to open the record.",
    grid: "Coordinate grid only",
    polar: "Polar coordinates appear in the list only.",
    fit: "Fit markers",
    tileError: "Base map unavailable.",
  },
  sw: {
    name: "Maeneo ya vifaa",
    apply: "Tafuta katika eneo hili",
    unavailable: "Ramani haipatikani. Tumia rejista hapa chini.",
    note: "Alama zinaonyesha ukurasa huu. Chagua msimbo ili kuona taarifa.",
    grid: "Gridi ya viwianishi pekee",
    polar: "Viwianishi vya ncha za dunia viko kwenye orodha pekee.",
    fit: "Onyesha alama",
    tileError: "Ramani ya msingi haipatikani.",
  },
};
type Props = {
  boundary?: Geometry;
  assets: Asset[];
  lang: keyof typeof text;
  select: (id: string) => void;
  filter: (bounds: string) => void;
};
function grid(map: Map) {
  const box = map.getBounds();
  const [lon, lat] = map.getCenter().toArray();
  function ticks(low: number, high: number) {
    const raw = (high - low) / 4;
    if (!(raw > 0)) return [];
    const unit = 10 ** Math.floor(Math.log10(raw));
    const step = ([1, 2, 5, 10].find((n) => n * unit >= raw) ?? 10) * unit;
    return Array.from(
      { length: 6 },
      (_, i) => (Math.ceil(low / step) + i) * step,
    ).filter((n) => n < high);
  }
  return [
    ...ticks(box.getWest(), box.getEast()).map((x) => ({
      axis: "lon",
      value: x,
      pos: map.project([x, lat]).x,
    })),
    ...ticks(box.getSouth(), box.getNorth()).map((y) => ({
      axis: "lat",
      value: y,
      pos: map.project([lon, y]).y,
    })),
  ];
}
function fit(map: Map, assets: Asset[]) {
  const bounds = new LngLatBounds();
  for (const a of assets)
    if (Math.abs(a.latitude) <= 85.05112878)
      bounds.extend([a.longitude, a.latitude]);
  if (!bounds.isEmpty())
    map.fitBounds(bounds, { padding: 55, maxZoom: 14, duration: 0 });
}
export default function AssetMap({
  assets,
  lang,
  select,
  filter,
  boundary,
}: Props) {
  const t = text[lang];
  const [mapReady, ready] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const instance = useRef<Map | null>(null);
  const [failed, fail] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [lines, setLines] = useState<ReturnType<typeof grid>>([]);
  const [center, setCenter] = useState("");
  useEffect(() => {
    if (!container.current) return;
    let map: Map;
    try {
      map = new Map({
        container: container.current,
        center: [0, 0],
        zoom: 1,
        renderWorldCopies: false,
        dragRotate: false,
        pitchWithRotate: false,
        maxPitch: 0,
        style: {
          version: 8,
          sources: tiles
            ? {
                base: {
                  type: "raster",
                  tiles: [tiles],
                  tileSize: 256,
                  attribution: import.meta.env.VITE_TILE_ATTRIBUTION,
                },
              }
            : {},
          layers: [
            {
              id: "paper",
              type: "background",
              paint: { "background-color": "#f3f7fb" },
            },
            ...(tiles
              ? [{ id: "base", type: "raster" as const, source: "base" }]
              : []),
          ],
        },
      });
    } catch {
      fail(true);
      return;
    }
    instance.current = map;
    map.on("load", () => ready(true));
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new ScaleControl({ unit: "metric" }), "bottom-left");
    map.on("error", () => setTileError(true));
    const update = () => {
      const { lat, lng } = map.getCenter();
      if (!tiles) setLines(grid(map));
      setCenter(lat.toFixed(5) + "°, " + lng.toFixed(5) + "°");
    };
    map.on("move", update);
    update();
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      instance.current = null;
      map.remove();
    };
  }, []);
  useEffect(() => {
    const map = instance.current;
    if (!map) return;
    if (!boundary) fit(map, assets);
  }, [assets, boundary]);
  useEffect(() => {
    const map = instance.current;
    if (!map) return;
    const markers = assets
      .filter((a) => Math.abs(a.latitude) <= 85.05112878)
      .map((a) => {
        const el = document.createElement("button");
        el.className = "map-code " + a.status;
        el.textContent = a.code;
        el.title = a.name;
        el.setAttribute("aria-label", a.code + " · " + a.name);
        el.onclick = () => select(a.id);
        return new Marker({ element: el, anchor: "bottom" })
          .setLngLat([a.longitude, a.latitude])
          .addTo(map);
      });
    return () => {
      markers.forEach((m) => m.remove());
    };
  }, [assets, select]);
  useEffect(() => {
    const map = instance.current;
    if (!mapReady || !map || !boundary) return;
    map.addSource("unit", {
      type: "geojson",
      data: { type: "Feature", geometry: boundary, properties: {} },
    });
    map.addLayer({
      id: "unit-fill",
      type: "fill",
      source: "unit",
      paint: { "fill-color": "#0065ad", "fill-opacity": 0.12 },
    });
    map.addLayer({
      id: "unit-edge",
      type: "line",
      source: "unit",
      paint: { "line-color": "#0065ad", "line-width": 2 },
    });
    const bounds = new LngLatBounds();
    for (const polygon of boundary.coordinates)
      for (const [lng, lat] of polygon[0])
        bounds.extend([lng, Math.min(85, Math.max(-85, lat))]);
    map.fitBounds(bounds, { padding: 45, duration: 0, maxZoom: 16 });
    return () => {
      if (instance.current !== map) return;
      map.removeLayer("unit-edge");
      map.removeLayer("unit-fill");
      map.removeSource("unit");
    };
  }, [boundary, mapReady]);
  function search() {
    const b = instance.current?.getBounds();
    if (!b) return;
    filter(
      [
        Math.max(-180, b.getWest()),
        Math.max(-90, b.getSouth()),
        Math.min(180, b.getEast()),
        Math.min(90, b.getNorth()),
      ].join(","),
    );
  }
  if (failed) return <p role="alert">{t.unavailable}</p>;
  return (
    <section className="spatial" aria-label={t.name}>
      <div className="map-pane">
        <div ref={container} className="map-canvas" />
        <div className="map-grid" aria-hidden="true">
          {lines.map((l) => (
            <span
              className={l.axis}
              key={l.axis + l.value}
              style={l.axis === "lon" ? { left: l.pos } : { top: l.pos }}
            >
              {Number(l.value.toFixed(6))}°
            </span>
          ))}
        </div>
        <code className="map-center">{center}</code>
      </div>
      <div className="actions">
        <button className="primary focus-visible:underline" onClick={search}>
          {t.apply}
        </button>
        <button
          onClick={() => instance.current && fit(instance.current, assets)}
        >
          {t.fit}
        </button>
        {!tiles && <span>{t.grid}</span>}
        {tileError && <span role="alert">{t.tileError}</span>}
      </div>
      <p>
        {t.note}{" "}
        {assets.some((a) => Math.abs(a.latitude) > 85.05112878) && t.polar}
      </p>
    </section>
  );
}

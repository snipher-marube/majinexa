import { states, kinds } from "./draftFields";
export const copy = {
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
    conflict:
      "This asset changed. Reopen it and review the latest status before saving again.",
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
    conflict:
      "Taarifa za mali hii zimebadilika. Fungua tena na uhakiki hali ya sasa kabla ya kuhifadhi.",
    refresh: "Pakia tena",
    saved: "Imehifadhiwa",
    count: "vilivyosajiliwa",
    details: "Maelezo",
  },
};
export type Status = (typeof states)[number];
export type Asset = {
  updated_at: string;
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
export type Labels = typeof copy.en;
export function status(t: Labels, value: string) {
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
export function AssetFields({
  t,
  initial,
}: {
  t: Labels;
  initial?: Record<string, string>;
}) {
  return (
    <>
      {(["name", "code", "owner", "operator"] as const).map((f) => (
        <label key={f}>
          {t[f]}
          <input
            required
            name={f}
            defaultValue={initial?.[f]}
            maxLength={f === "code" ? 48 : 120}
            pattern={f === "code" ? "[a-zA-Z0-9][a-zA-Z0-9._\\-]*" : undefined}
          />
        </label>
      ))}
      <label>
        {t.kind}
        <select name="kind" defaultValue={initial?.kind}>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {t[k]}
            </option>
          ))}
        </select>
      </label>
      {status(t, initial?.status ?? "unknown")}
      {(["latitude", "longitude"] as const).map((f, i) => (
        <label key={f}>
          {t[f]}
          <input
            type="number"
            name={f}
            defaultValue={initial?.[f]}
            required
            step="any"
            min={i ? -180 : -90}
            max={i ? 180 : 90}
          />
        </label>
      ))}
    </>
  );
}

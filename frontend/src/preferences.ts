import Dexie from "dexie";

export type Language = "en" | "sw";
const db = new Dexie("majinexa-device");
db.version(1).stores({ preferences: "key" });
const preferences = db.table<{ key: "language"; value: Language }, string>(
  "preferences",
);

export async function languagePreference(): Promise<Language> {
  try {
    const saved = await preferences.get("language");
    return saved?.value === "sw" ? "sw" : "en";
  } catch {
    return "en";
  }
}

export async function rememberLanguage(value: Language) {
  try {
    await preferences.put({ key: "language", value });
  } catch {
    // Browsers may deny device storage. Keep the current tab usable.
  }
}

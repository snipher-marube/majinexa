import { FieldMode, type Capture, type Correction } from "./drafts";
import { FieldForm, DraftEditor } from "./DraftQueue";
import Offline from "./Offline";
import {
  languagePreference,
  rememberLanguage,
  type Language,
} from "./preferences";
import Session from "./Session";
import { useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route } from "react-router";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { readiness } from "./status";
const client = new QueryClient();
const labels = {
  en: [
    "Water infrastructure monitoring",
    "Service status",
    "Checking connection…",
    "Service available",
    "Service unavailable",
    "Check again",
  ],
  sw: [
    "Ufuatiliaji wa miundombinu ya maji",
    "Hali ya huduma",
    "Inakagua muunganisho…",
    "Huduma inapatikana",
    "Huduma haipatikani",
    "Kagua tena",
  ],
};
function Home() {
  const [capture, setCapture] = useState<Capture | Correction | null>(null);
  const main = useRef<HTMLElement>(null);
  const wasCollecting = useRef(false);
  useEffect(() => {
    if (wasCollecting.current && !capture && !document.hidden)
      main.current?.focus();
    wasCollecting.current = Boolean(capture);
  }, [capture]);
  const [lang, setLang] = useState<Language>("en");
  const [online, setOnline] = useState(navigator.onLine);
  const [chosen, choose] = useState(false);
  useEffect(() => {
    let active = true;
    if (!chosen)
      void languagePreference().then((value) => {
        if (active) setLang(value);
      });
    return () => {
      active = false;
    };
  }, [chosen]);
  useEffect(() => {
    const disconnect = () => {
      client.clear();
      setOnline(false);
    };
    const reconnect = () => {
      setOnline(true);
      void client.invalidateQueries({ queryKey: ["ready"] });
    };
    window.addEventListener("offline", disconnect);
    window.addEventListener("online", reconnect);
    return () => {
      window.removeEventListener("offline", disconnect);
      window.removeEventListener("online", reconnect);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [, , checking, ready, down, retry] = labels[lang];
  const query = useQuery({
    queryKey: ["ready"],
    enabled: online,
    queryFn: readiness,
    retry: false,
    networkMode: "always",
  });
  return (
    <>
      <a className="skip-link" href="#content">
        {lang === "en" ? "Skip to main content" : "Ruka hadi maudhui makuu"}
      </a>
      <header className="mast">
        <div className="wrap">
          <strong>
            <svg width="34" height="36" viewBox="0 0 34 36" aria-hidden="true">
              <path
                fill="#0065ad"
                d="M17 0Q3 15 3 22a14 14 0 0 0 28 0Q31 15 17 0"
              />
              <path
                d="M4 21q6 -5 13 0t13 0M6 27q5 -4 11 0t11 0"
                stroke="white"
                fill="none"
                strokeWidth="2.5"
              />
            </svg>
            MajiNexa
          </strong>
          <button
            className="language focus-visible:underline"
            lang={lang === "en" ? "sw" : "en"}
            onClick={() => {
              const next = lang === "en" ? "sw" : "en";
              choose(true);
              setLang(next);
              void rememberLanguage(next);
            }}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <circle cx="10" cy="10" r="9" />
              <ellipse cx="10" cy="10" rx="4" ry="9" />
              <path d="M1 10h18" />
            </svg>
            {lang === "en" ? "Kiswahili" : "English"}
          </button>
        </div>
      </header>
      <main ref={main} id="content" tabIndex={-1} className="wrap">
        <FieldMode.Provider value={setCapture}>
          {capture && "row" in capture ? (
            <DraftEditor correction={capture} lang={lang} online={online} />
          ) : capture ? (
            <FieldForm capture={capture} lang={lang} online={online} />
          ) : online ? (
            <Session lang={lang} />
          ) : (
            <Offline lang={lang} />
          )}
        </FieldMode.Provider>
      </main>
      {online && (
        <footer className="wrap">
          <span role="status" className={query.isSuccess ? "online" : ""}>
            {query.isFetching ? checking : query.isSuccess ? ready : down}
          </span>
          <button
            aria-disabled={query.isFetching}
            onClick={() => {
              if (!query.isFetching) void query.refetch();
            }}
          >
            {retry}
          </button>
        </footer>
      )}
    </>
  );
}
export default function App() {
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

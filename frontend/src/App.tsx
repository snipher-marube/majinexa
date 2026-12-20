import Session from "./Session";
import { useState, useEffect } from "react";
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
  const [lang, setLang] = useState<"en" | "sw">("en");
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [, , checking, ready, down, retry] = labels[lang];
  const query = useQuery({
    queryKey: ["ready"],
    queryFn: readiness,
    retry: false,
    networkMode: "always",
  });
  return (
    <main>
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
            onClick={() => setLang(lang === "en" ? "sw" : "en")}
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
      <div className="wrap">
        <Session lang={lang} />
        <footer>
          <span role="status" className={query.isSuccess ? "online" : ""}>
            {query.isFetching ? checking : query.isSuccess ? ready : down}
          </span>
          <button
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {retry}
          </button>
        </footer>
      </div>
    </main>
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

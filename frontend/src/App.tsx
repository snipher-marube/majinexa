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
  const [title, status, checking, ready, down, retry] = labels[lang];
  const query = useQuery({
    queryKey: ["ready"],
    queryFn: readiness,
    retry: false,
    networkMode: "always",
  });
  return (
    <main className="min-h-screen bg-teal-50 text-slate-950 px-6 py-12">
      <div className="mx-auto max-w-3xl">
        <header className="flex justify-between items-center">
          <strong className="text-2xl text-teal-900">MajiNexa</strong>
          <button
            className="underline p-3"
            lang={lang === "en" ? "sw" : "en"}
            onClick={() => setLang(lang === "en" ? "sw" : "en")}
          >
            {lang === "en" ? "Kiswahili" : "English"}
          </button>
        </header>
        <h1 className="mt-24 mb-10 text-4xl sm:text-6xl font-semibold tracking-tight">
          {title}
        </h1>
        <section className="bg-white rounded-2xl p-8 border border-teal-200">
          <h2 className="font-medium">{status}</h2>
          <p role="status" className="text-2xl my-4">
            {query.isFetching ? checking : query.isSuccess ? ready : down}
          </p>
          <button
            className="bg-teal-800 text-white rounded-lg px-5 py-3 disabled:opacity-60"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {retry}
          </button>
        </section>
        <Session lang={lang} />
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

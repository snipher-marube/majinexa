import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

const labels = {
  en: {
    title: "Account activity",
    sign_in: "Signed in",
    sign_out: "Signed out",
    recovery: "Operator reset your password",
    previous: "Newer",
    next: "Older",
    empty: "No recorded activity.",
    error: "Unable to load activity. Check your session.",
    retry: "Retry",
  },
  sw: {
    title: "Shughuli za akaunti",
    sign_in: "Uliingia",
    sign_out: "Ulitoka",
    recovery: "Msimamizi alibadilisha nenosiri lako",
    previous: "Mpya zaidi",
    next: "Za zamani",
    empty: "Hakuna shughuli zilizorekodiwa.",
    error: "Imeshindikana kupakia shughuli. Hakikisha umeingia.",
    retry: "Jaribu tena",
  },
};
type HistoryPage = {
  results: {
    action: "sign_in" | "sign_out" | "recovery";
    created_at: string;
  }[];
  next: string | null;
};
export default function Activity({
  user,
  lang,
}: {
  user: string;
  lang: keyof typeof labels;
}) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const t = labels[lang];
  const history = useQuery<HistoryPage>({
    queryKey: ["activity", user, page],
    enabled: open,
    retry: false,
    gcTime: 0,
    networkMode: "always",
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/v1/session/activity/?page=" + page, {
        cache: "no-store",
        signal,
      });
      if (!response.ok) throw Error();
      return response.json();
    },
  });
  return (
    <div className="mt-5">
      <button
        aria-expanded={open}
        className="underline py-2 focus-visible:decoration-2"
        onClick={() => {
          setOpen(!open);
          setPage(1);
        }}
      >
        {t.title}
      </button>
      {open && (
        <div>
          {history.isError ? (
            <p role="alert">
              {t.error}{" "}
              <button
                className="underline"
                onClick={() => void history.refetch()}
              >
                {t.retry}
              </button>
            </p>
          ) : history.isPending ? (
            <p>…</p>
          ) : (
            <>
              {!history.data.results.length && <p>{t.empty}</p>}
              <ol>
                {history.data.results.map(({ action, created_at }) => (
                  <li
                    key={created_at + action}
                    className="flex justify-between gap-3 flex-wrap py-2 border-b"
                  >
                    <span>{t[action]}</span>
                    <time dateTime={created_at}>
                      {new Date(created_at).toLocaleString(lang)}
                    </time>
                  </li>
                ))}
              </ol>
              {page > 1 && (
                <button
                  className="p-3 underline"
                  onClick={() => setPage(page - 1)}
                >
                  {t.previous}
                </button>
              )}
              {history.data.next && (
                <button
                  className="p-3 underline"
                  onClick={() => setPage(page + 1)}
                >
                  {t.next}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

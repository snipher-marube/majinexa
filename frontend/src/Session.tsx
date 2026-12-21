import Survey from "./Survey";
import Activity from "./Activity";
import Memberships from "./Memberships";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";

const url = "/api/v1/session/";
const copy = {
  en: [
    "Institutional account",
    "Username",
    "Password",
    "Sign in",
    "Sign out",
    "Signed in",
    "Unable to verify your session. Try again.",
    "Check your username and password.",
    "Try again",
    "Too many attempts. Wait a minute.",
    "Sign-in request blocked. Refresh the page and try again.",
  ],
  sw: [
    "Akaunti ya taasisi",
    "Jina la mtumiaji",
    "Nenosiri",
    "Ingia",
    "Toka",
    "Umeingia",
    "Imeshindikana kuthibitisha kipindi chako. Jaribu tena.",
    "Kagua jina la mtumiaji na nenosiri.",
    "Jaribu tena",
    "Majaribio mengi. Subiri dakika moja.",
    "Ombi la kuingia limezuiwa. Pakia ukurasa upya na ujaribu tena.",
  ],
};
async function current() {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 403) return false;
  if (!response.ok) throw Error();
  const id: string = (await response.json()).user_id;
  if (!id) throw Error();
  return id;
}
export default function Session({ lang }: { lang: "en" | "sw" }) {
  const labels = copy[lang];
  const client = useQueryClient();
  const session = useQuery({
    queryKey: ["session"],
    queryFn: current,
    retry: false,
    networkMode: "always",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(0);
  const returning = useRef<"in" | "out" | null>(null);
  const signedIn = useRef<HTMLParagraphElement>(null);
  const username = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (returning.current === "in" && session.data) {
      signedIn.current?.focus();
      returning.current = null;
    } else if (returning.current === "out" && session.data === false) {
      username.current?.focus();
      returning.current = null;
    }
  }, [session.data]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const signed = session.data;
    const form = event.currentTarget;
    setBusy(true);
    setError(0);
    try {
      const csrf = await fetch(url + "csrf/", {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      const token = document.cookie
        .split("; ")
        .find((v) => v.startsWith("csrftoken="))
        ?.split("=")[1];
      if (!csrf.ok || !token) throw Error();
      const response = await fetch(signed ? url : url + "login/", {
        method: signed ? "DELETE" : "POST",
        headers: { "X-CSRFToken": token },
        body: signed ? undefined : new FormData(form),
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok) {
        form.reset();
        const next = new URLSearchParams(window.location.search).get("next");
        if (!signed && (next === "/api/docs/" || next === "/api/redoc/")) {
          window.location.replace(next);
          return;
        }
        returning.current = signed ? "out" : "in";
        client.clear();
      } else
        setError(
          response.status === 429
            ? 9
            : !signed && response.status === 403
              ? response.headers
                  .get("content-type")
                  ?.includes("application/json")
                ? 7
                : 10
              : 6,
        );
    } catch {
      setError(6);
    } finally {
      setBusy(false);
      void session.refetch();
    }
  }
  return (
    <section className={session.data ? "workspace" : "entry"}>
      {!session.data && <Survey lang={lang} />}
      <div className={session.data ? "identity" : "credentials"}>
        {!session.data && (
          <>
            <p className="eyebrow">{labels[0]}</p>
            <h2>{labels[3]}</h2>
          </>
        )}
        {session.isError ? (
          <>
            <p role="alert">{labels[6]}</p>
            <button
              className="underline py-3"
              onClick={() => void session.refetch()}
            >
              {labels[8]}
            </button>
          </>
        ) : session.isPending ? (
          <p aria-live="polite">
            {lang === "en"
              ? "Checking your session…"
              : "Tunakagua kipindi chako…"}
          </p>
        ) : (
          <form
            aria-label={labels[0]}
            className="mt-4 grid gap-4"
            onSubmit={submit}
          >
            {session.data ? (
              <p ref={signedIn} tabIndex={-1}>
                {labels[5]}
              </p>
            ) : (
              <>
                <label>
                  {labels[1]}
                  <input
                    className="block border rounded p-2 w-full"
                    ref={username}
                    name="username"
                    autoComplete="username"
                    required
                  />
                </label>
                <label>
                  {labels[2]}
                  <input
                    className="block border rounded p-2 w-full"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
              </>
            )}
            {error !== 0 && <p role="alert">{labels[error]}</p>}
            <button
              className={
                session.data
                  ? "underline focus-visible:decoration-2"
                  : "primary focus-visible:underline"
              }
              aria-disabled={busy}
            >
              {labels[session.data ? 4 : 3]}
            </button>
          </form>
        )}
        {session.data === false && !session.isError && (
          <p className="mt-4">
            {lang === "en"
              ? "Forgot your password? Contact your institution’s account operator for identity verification."
              : "Umesahau nenosiri? Wasiliana na msimamizi wa akaunti wa taasisi yako ili kuthibitisha utambulisho wako."}
          </p>
        )}
        {session.data && !session.isError && (
          <Activity
            key={`activity-${session.data}`}
            user={session.data}
            lang={lang}
          />
        )}
        {session.data && !session.isError && (
          <Memberships key={session.data} user={session.data} lang={lang} />
        )}
      </div>
    </section>
  );
}

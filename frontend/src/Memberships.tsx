import ToolPopover from "./ToolPopover";
import Register from "./Register";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";

const text = {
  en: {
    id: "Your account ID",
    org: "Organization",
    members: "Members",
    viewer: "Viewer",
    manager: "Manager",
    add: "Grant access",
    remove: "Revoke access",
    change: "Change role to",
    account: "Existing account ID",
    role: "Role",
    failed: "Unable to complete this request. Check access and refresh.",
    refreshMembers: "Refresh members",
    refresh: "Refresh organizations",
    next: "Next",
    prev: "Previous",
    saved: "Membership updated.",
    confirm: "Confirm access change",
    empty: "No organizations.",
  },
  sw: {
    id: "Kitambulisho cha akaunti yako",
    org: "Taasisi",
    members: "Wanachama",
    viewer: "Mtazamaji",
    manager: "Msimamizi",
    add: "Ruhusu ufikiaji",
    remove: "Ondoa ufikiaji",
    change: "Badilisha jukumu kuwa",
    account: "Kitambulisho cha akaunti iliyopo",
    role: "Jukumu",
    failed: "Ombi halijakamilika. Hakikisha una ruhusa kisha upakue tena.",
    refreshMembers: "Pakia wanachama tena",
    refresh: "Pakia taasisi tena",
    next: "Inayofuata",
    prev: "Iliyotangulia",
    saved: "Uanachama umesasishwa.",
    confirm: "Thibitisha mabadiliko ya ruhusa",
    empty: "Hakuna taasisi.",
  },
};
type Labels = typeof text.en;
type Role = "manager" | "viewer";
type Org = { id: string; name: string; role: Role };
type Member = { id: number; user_id: string; role: Role };
type Page<T> = { results: T[]; next: string | null; previous: string | null };
const base = "/api/v1/organizations/";
const button =
  "focus-visible:underline px-3 py-2 border rounded-lg disabled:opacity-50";
function usePage<T>(path: string, user: string) {
  const [page, setPage] = useState(1);
  const query = useQuery<Page<T>>({
    queryKey: ["access", user, path, page],
    retry: false,
    gcTime: 0,
    networkMode: "always",
    queryFn: async ({ signal }) => {
      const result = await fetch(path + "?page=" + page, {
        signal,
        cache: "no-store",
      });
      if (!result.ok) throw Error();
      return result.json();
    },
  });
  function controls(t: Labels) {
    return (
      <div className="flex gap-2 my-3">
        {query.isError && <p role="alert">{t.failed}</p>}
        {page > 1 && (
          <button className={button} onClick={() => setPage(page - 1)}>
            {t.prev}
          </button>
        )}
        <button
          className={path === base ? button + " refresh-org" : button}
          onClick={() => void query.refetch()}
        >
          {path === base && (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10a8 8 0 1 0-1 7M20 4v6h-6" />
            </svg>
          )}
          <span>{path === base ? t.refresh : t.refreshMembers}</span>
        </button>
        {query.data?.next && (
          <button className={button} onClick={() => setPage(page + 1)}>
            {t.next}
          </button>
        )}
      </div>
    );
  }
  return { query, controls, setPage };
}

export default function Memberships({
  user,
  lang,
}: {
  user: string;
  lang: keyof typeof text;
}) {
  const t = text[lang];
  const { query, controls } = usePage<Org>(base, user);
  const [selected, select] = useState("");
  const orgs = query.isError ? [] : (query.data?.results ?? []);
  const org = orgs.find((o) => o.id === selected) ?? orgs[0];
  return (
    <div className="workspace-body">
      <div className="orgbar">
        {org ? (
          <label>
            {t.org}
            <select
              className="border rounded w-full p-2"
              value={org.id}
              onChange={(e) => select(e.target.value)}
            >
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {t[o.role]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          query.isSuccess && <p>{t.empty}</p>
        )}
        {controls(t)}
      </div>
      {org && <Register user={user} key={org.id} org={org} lang={lang} />}
      <details className="members">
        <summary>{t.members}</summary>
        <p>
          {t.id} <code>{user}</code>
        </p>
        {org?.role === "manager" && (
          <Roster key={org.id} user={user} org={org} t={t} />
        )}
      </details>
      <ToolPopover
        tool="api-docs"
        lang={lang}
        title={lang === "en" ? "API documentation" : "Nyaraka za API"}
      >
        <p>
          {lang === "en"
            ? "Swagger UI runs requests with your signed-in account. Changes affect real records."
            : "Swagger UI hutumia akaunti yako kutuma maombi. Mabadiliko huathiri rekodi halisi."}
        </p>
        <nav className="actions api-links" aria-label="API">
          <a href="/api/docs/" target="_blank" rel="noopener noreferrer">
            Swagger UI
          </a>
          <a href="/api/redoc/" target="_blank" rel="noopener noreferrer">
            ReDoc
          </a>
          <a href="/api/schema/" download="majinexa.yaml">
            {lang === "en" ? "Download OpenAPI (YAML)" : "Pakua OpenAPI (YAML)"}
          </a>
          <a href="/api/schema/?format=json" download="majinexa.json">
            {lang === "en" ? "Download OpenAPI (JSON)" : "Pakua OpenAPI (JSON)"}
          </a>
        </nav>
      </ToolPopover>
    </div>
  );
}

function Roster({ user, org, t }: { user: string; org: Org; t: Labels }) {
  const path = base + org.id + "/memberships/";
  const { query, controls, setPage } = usePage<Member>(path, user);
  const mutation = useMutation({
    networkMode: "always",
    mutationFn: async ({
      method,
      id,
      body,
    }: {
      method: string;
      id?: number;
      body?: object;
    }) => {
      const token = document.cookie
        .split("; ")
        .find((c) => c.startsWith("csrftoken="))
        ?.split("=")[1];
      if (!token) throw Error();
      const res = await fetch(id ? path + id + "/" : path, {
        method,
        headers: { "X-CSRFToken": token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error();
    },
    onSettled: async () => {
      setPage(1);
      await query.refetch();
    },
  });
  const members = query.isSuccess ? query.data.results : [];
  return (
    <section>
      {controls(t)}
      {mutation.isError && <p role="alert">{t.failed}</p>}
      {mutation.isSuccess && <p role="status">{t.saved}</p>}
      {query.isSuccess && (
        <fieldset disabled={mutation.isPending}>
          <form
            className="grid gap-2 my-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              const user_id = String(data.get("user_id")).trim();
              const role = data.get("role") as Role;
              if (
                window.confirm(
                  [t.confirm, org.name, user_id, t[role]].join("\n"),
                )
              )
                mutation.mutate(
                  { method: "POST", body: { user_id, role } },
                  { onSuccess: () => form.reset() },
                );
            }}
          >
            <label>
              {t.account}
              <input
                required
                name="user_id"
                className="block border rounded w-full p-2"
              />
            </label>
            <label>
              {t.role}{" "}
              <select name="role" className="border rounded p-2">
                <option value="viewer">{t.viewer}</option>
                <option value="manager">{t.manager}</option>
              </select>
            </label>
            <button className={button}>{t.add}</button>
          </form>
          <ul>
            {members.map((m) => {
              const role = m.role === "manager" ? "viewer" : "manager";
              const change = t.change + " " + t[role];
              const confirm = (action: string) =>
                window.confirm([org.name, m.user_id, action].join("\n"));
              return (
                <li className="border-t py-3" key={m.id}>
                  <code className="break-all">{m.user_id}</code> · {t[m.role]}
                  {user !== m.user_id && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      <button
                        className={button}
                        onClick={() =>
                          confirm(change) &&
                          mutation.mutate({
                            method: "PATCH",
                            id: m.id,
                            body: { role },
                          })
                        }
                      >
                        {change}
                      </button>
                      <button
                        className={button + " text-red-800"}
                        onClick={() =>
                          confirm(t.remove) &&
                          mutation.mutate({ method: "DELETE", id: m.id })
                        }
                      >
                        {t.remove}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}
    </section>
  );
}

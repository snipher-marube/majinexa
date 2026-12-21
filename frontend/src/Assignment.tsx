import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { copy } from "./AssetFields";
import { useReportPost } from "./useReportPost";

export type Responsibility = {
  assignment: "mine" | "assigned" | "inactive" | "unassigned";
  assignment_revision: number;
};
type Member = { id: number; user_id: string; role: "viewer" | "manager" };
type Event = {
  revision: number;
  recipient_id: string | null;
  actor_id: string;
  reason: string;
  created_at: string;
};
const labels = {
  en: {
    mine: "Assigned to you",
    assigned: "Assigned",
    inactive: "Inactive account · reassign",
    unassigned: "Unassigned",
    title: "Assignment",
    member: "Responsible member",
    clear: "Clear assignment",
    reason: "Reason for change",
    save: "Save assignment",
    history: "Assignment history",
    by: "Changed by",
    manager: "Manager",
    viewer: "Viewer",
    conflict: "Assignment changed. Review the latest history and choose again.",
    invalid:
      "Choose a different member or clear the assignment and enter a reason.",
    missing: "Order or membership unavailable. Check the current roster.",
    hint: "Verify the account ID in Members. Assignment does not change permissions or send a notification.",
    more: "Next members",
    back: "Previous members",
  },
  sw: {
    mine: "Umepangiwa kazi hii",
    assigned: "Kazi imekabidhiwa",
    inactive: "Akaunti haifanyi kazi · chagua mwingine",
    unassigned: "Bado haijakabidhiwa",
    title: "Ugawaji wa kazi",
    member: "Mwanachama anayewajibika",
    clear: "Ondoa mgawo",
    reason: "Sababu ya mabadiliko",
    save: "Hifadhi mgawo",
    history: "Historia ya ugawaji",
    by: "Aliyebadilisha",
    manager: "Msimamizi",
    viewer: "Mtazamaji",
    conflict: "Mgawo umebadilika. Kagua historia na uchague tena.",
    invalid: "Chagua mwanachama mwingine au ondoa mgawo na uandike sababu.",
    missing: "Kazi au uanachama haupatikani. Kagua orodha ya wanachama.",
    hint: "Thibitisha kitambulisho kwenye Wanachama. Ugawaji haubadili ruhusa wala kutuma arifa.",
    more: "Wanachama wanaofuata",
    back: "Wanachama waliotangulia",
  },
};
async function load<T>(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw Error();
  return response.json() as Promise<{ results: T[]; next: string | null }>;
}
export function Assignment({
  order,
  manager,
  lang,
  url,
  roster,
  refresh,
}: {
  order: Responsibility;
  manager: boolean;
  lang: keyof typeof copy;
  url: string;
  roster: string;
  refresh: () => Promise<unknown>;
}) {
  const t = labels[lang],
    common = copy[lang];
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [people, setPeople] = useState(1);
  const save = useReportPost(url);
  const members = useQuery({
    queryKey: [roster, "active", people],
    enabled: manager && open,
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) =>
      load<Member>(roster + "?active_only=true&page=" + people, signal),
  });
  const history = useQuery({
    queryKey: [url, page, order.assignment_revision],
    enabled: manager && open,
    retry: false,
    gcTime: 0,
    queryFn: ({ signal }) => load<Event>(url + "?page=" + page, signal),
  });
  function reload() {
    setPage(1);
    void refresh();
    void members.refetch();
    if (page === 1) void history.refetch();
  }
  if (!manager) return <p>{t[order.assignment]}</p>;
  return (
    <details
      className="assignment"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        {t.title} · {t[order.assignment]}
      </summary>
      {members.isError || history.isError ? (
        <p role="alert">
          {common.error} <button onClick={reload}>{common.refresh}</button>
        </p>
      ) : members.isPending || history.isPending ? (
        <p>{common.wait}</p>
      ) : (
        <>
          <form
            className="assetform"
            onChange={() => save.reset()}
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              const member = data.get("member");
              const payload = JSON.stringify({
                membership_id: member === "clear" ? null : Number(member),
                reason: data.get("reason"),
                expected_revision: order.assignment_revision,
              });
              save.mutate(payload, {
                onSuccess: () => {
                  form.reset();
                  reload();
                },
                onError: reload,
              });
            }}
          >
            <div>
              <label>
                {t.member}
                <select
                  name="member"
                  key={people + "-" + order.assignment_revision}
                  required
                  defaultValue=""
                  disabled={save.isPending}
                >
                  <option value="" disabled>
                    —
                  </option>
                  {order.assignment !== "unassigned" && (
                    <option value="clear">{t.clear}</option>
                  )}
                  {members.data.results.map((m) => (
                    <option key={m.id} value={m.id}>
                      {t[m.role]} · {m.user_id}
                    </option>
                  ))}
                </select>
              </label>
              <small>{t.hint}</small>
              {people > 1 && (
                <button
                  type="button"
                  disabled={save.isPending}
                  onClick={() => setPeople(people - 1)}
                >
                  {t.back}
                </button>
              )}
              {members.data.next && (
                <button
                  type="button"
                  disabled={save.isPending}
                  onClick={() => setPeople(people + 1)}
                >
                  {t.more}
                </button>
              )}
            </div>
            <label>
              {t.reason}
              <textarea
                name="reason"
                required
                maxLength={500}
                disabled={save.isPending}
              />
            </label>
            <button className="primary" disabled={save.isPending}>
              {t.save}
            </button>
            {save.isError && (
              <p role="alert">
                {save.error.message === "409"
                  ? t.conflict
                  : save.error.message === "404"
                    ? t.missing
                    : save.error.message === "400"
                      ? t.invalid
                      : common.error}
              </p>
            )}
            {save.isSuccess && <p role="status">{common.saved}</p>}
          </form>
          {history.data.results.length > 0 && <h4>{t.history}</h4>}
          {history.data.results.map((event) => (
            <div className="assignment-event" key={event.revision}>
              <strong>
                #{event.revision} · {event.recipient_id ?? t.unassigned}
              </strong>{" "}
              · {new Date(event.created_at).toLocaleString(lang)}
              <p>{event.reason}</p>
              <small>
                {t.by} · {event.actor_id}
              </small>
            </div>
          ))}
          {page > 1 && (
            <button onClick={() => setPage(page - 1)}>{common.previous}</button>
          )}
          {history.data.next && (
            <button onClick={() => setPage(page + 1)}>{common.next}</button>
          )}
        </>
      )}
    </details>
  );
}

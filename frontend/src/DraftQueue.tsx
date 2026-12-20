import { sendDraft } from "./sendDraft";
import { useRef, useContext, useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { AssetFields, copy } from "./AssetFields";
import {
  FieldMode,
  access,
  drafts,
  readDrafts,
  store,
  type Capture,
} from "./drafts";
import type { Language } from "./preferences";

const labels = {
  en: {
    field: "Field mode",
    recheck: "Recheck drafts",
    check: "Check all fields. Names cannot be blank.",
    damaged:
      "Draft could not be verified. It remains on this device. Contact your operator if rechecking fails.",
    save: "Save on device",
    done: "Finish collection",
    saved: "Draft saved on this device.",
    review: "Review drafts",
    retry: "Upload interrupted. Retrying this draft…",
    send: "Send to register",
    remove: "Discard",
    confirm: "Permanently discard this draft?",
    empty: "No pending drafts for this account and organization.",
    error:
      "Could not complete the request. Check access, connection and device storage.",
    invalid:
      "This draft was rejected. Check for a duplicate code before retrying.",
    hint: "Save each asset before leaving this page. Reconnect and review drafts to send them. Clearing browser storage deletes pending drafts.",
    offline: "Offline",
    online: "Connected",
    leave: "Discard unsaved form changes?",
    close: "Close drafts",
  },
  sw: {
    field: "Hali ya kazi ya nje",
    recheck: "Kagua rasimu tena",
    check: "Kagua sehemu zote. Majina hayawezi kuwa tupu.",
    damaged:
      "Rasimu haijathibitishwa. Bado iko kwenye kifaa hiki. Wasiliana na msimamizi ikiwa ukaguzi utashindwa tena.",
    save: "Hifadhi kwenye kifaa",
    done: "Maliza ukusanyaji",
    saved: "Rasimu imehifadhiwa kwenye kifaa hiki.",
    review: "Kagua rasimu",
    retry: "Utumaji umekatizwa. Tunajaribu kutuma rasimu tena…",
    send: "Tuma kwenye rejista",
    remove: "Futa",
    confirm: "Futa rasimu hii kabisa?",
    empty: "Hakuna rasimu za akaunti na taasisi hii.",
    error: "Ombi halijakamilika. Kagua ruhusa, muunganisho na nafasi ya kifaa.",
    invalid: "Rasimu imekataliwa. Kagua kama msimbo umetumika.",
    hint: "Hifadhi kila kifaa kabla ya kutoka. Unganisha tena na ukague rasimu ili kuzituma. Kufuta data ya kivinjari huondoa rasimu.",
    offline: "Nje ya mtandao",
    online: "Imeunganishwa",
    leave: "Futa mabadiliko ambayo hayajahifadhiwa?",
    close: "Funga rasimu",
  },
};
export function FieldForm({
  capture,
  lang,
  online,
}: {
  capture: Capture;
  lang: Language;
  online: boolean;
}) {
  const t = labels[lang],
    finish = useContext(FieldMode);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const save = useMutation({
    networkMode: "always",
    gcTime: 0,
    mutationFn: (data: FormData) => store(capture, data),
  });
  return (
    <section className="workspace">
      <h1>
        {t.field} · {capture.name}
      </h1>
      <p>{online ? t.online : t.offline}</p>
      <p>{t.hint}</p>
      <form
        autoComplete="off"
        onChange={() => {
          setDirty(true);
          save.reset();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          save.mutate(new FormData(form), {
            onSuccess: () => {
              form.reset();
              setDirty(false);
            },
          });
        }}
      >
        <fieldset className="assetform" disabled={save.isPending}>
          <AssetFields t={copy[lang]} />
          <div className="actions">
            <button className="primary focus-visible:underline">
              {t.save}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!dirty || confirm(t.leave)) finish(null);
              }}
            >
              {t.done}
            </button>
          </div>
        </fieldset>
      </form>
      {save.isSuccess && <p role="status">{t.saved}</p>}
      {save.isError && (
        <p role="alert">
          {save.error.message === "invalid" ? t.check : t.error}
        </p>
      )}
    </section>
  );
}

type Item = Awaited<ReturnType<typeof readDrafts>>[number];
export function DraftQueue({
  user,
  org,
  lang,
  refresh,
}: {
  user: string;
  org: { id: string; name: string };
  lang: Language;
  refresh: () => void;
}) {
  const t = labels[lang],
    start = useContext(FieldMode);
  const scope = user + "/" + org.id;
  const [items, setItems] = useState<Item[] | null>(null);
  const upload = useRef<AbortController | null>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => () => upload.current?.abort(), [scope]);
  const action = useMutation({
    retry: false,
    onSettled: () => setRetrying(false),
    networkMode: "always",
    gcTime: 0,
    mutationFn: async (
      op: "capture" | "review" | { item: Item; send: boolean },
    ) => {
      if (op === "capture") {
        const key = await access(user, org.id, "encrypt");
        await drafts.where({ scope }).count();
        return () => start({ scope, key, name: org.name });
      }
      if (op === "review") {
        const rows = await readDrafts(
          scope,
          await access(user, org.id, "decrypt"),
        );
        return () => setItems(rows);
      }
      const { item, send } = op;
      if (!item.fields) throw Error();
      if (send) {
        const token = document.cookie
          .split("; ")
          .find((v) => v.startsWith("csrftoken="))
          ?.split("=")[1];
        if (!token) throw Error();
        const controller = new AbortController();
        upload.current = controller;
        await sendDraft(
          "/api/v1/organizations/" + org.id + "/assets/",
          {
            "Content-Type": "application/json",
            "X-CSRFToken": token,
            "X-Draft-Owner": user,
            "Idempotency-Key": item.id,
          },
          JSON.stringify(item.fields),
          controller.signal,
          () => setRetrying(true),
        );
      }
      await drafts.delete(item.id);
      return () => {
        setItems((current) => current?.filter((i) => i.id !== item.id) ?? null);
        if (send) refresh();
      };
    },
    onSuccess: (apply) => apply(),
  });
  return (
    <fieldset disabled={action.isPending}>
      <button
        className="focus-visible:underline"
        onClick={() => action.mutate("capture")}
      >
        {t.field}
      </button>
      <button
        onClick={() => {
          if (items) {
            setItems(null);
            action.reset();
          } else action.mutate("review");
        }}
      >
        {items ? t.close : t.review}
      </button>
      {retrying && <p role="status">{t.retry}</p>}
      {action.isError && (
        <p role="alert">
          {action.error.message === "invalid" ? t.invalid : t.error}
        </p>
      )}
      {items?.length === 0 && <p role="status">{t.empty}</p>}
      {items?.some((item) => !item.fields) && (
        <>
          <p role="alert">
            {t.damaged} ({items.filter((item) => !item.fields).length})
          </p>
          <button
            onClick={() => {
              setItems(null);
              action.mutate("review");
            }}
          >
            {t.recheck}
          </button>
        </>
      )}
      {items?.map(({ id, fields }) =>
        fields ? (
          <div key={id} className="detail">
            <strong>
              {fields.name} · {fields.code}
            </strong>
            <div>
              {Object.entries(fields)
                .filter(([k]) => k !== "name" && k !== "code")
                .map(([k, v]) => (
                  <p key={k}>
                    {copy[lang][k as keyof typeof copy.en]} · {v}
                  </p>
                ))}
            </div>
            <div>
              <button
                onClick={() =>
                  action.mutate({ item: { id, fields }, send: true })
                }
              >
                {t.send}
              </button>
              <button
                onClick={() => {
                  if (confirm(t.confirm))
                    action.mutate({ item: { id, fields }, send: false });
                }}
              >
                {t.remove}
              </button>
            </div>
          </div>
        ) : null,
      )}
    </fieldset>
  );
}

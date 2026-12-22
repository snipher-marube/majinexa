import { ObservationFields, ObservationReview } from "./AssetReports";
import type { ObservationTarget } from "./draftFields";
import { sendDraft } from "./sendDraft";
import { useRef, useContext, useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { AssetFields, copy } from "./AssetFields";
import {
  FieldMode,
  access,
  drafts,
  draftLimit,
  readDrafts,
  revise,
  replaceDraft,
  store,
  type Capture,
  type Correction,
} from "./drafts";
import type { Language } from "./preferences";

function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}

const labels = {
  en: {
    edit: "Edit draft",
    cancel: "Cancel",
    saveChanges: "Save changes",
    locked:
      "Upload history uncertain. Check the register and retry this draft unchanged.",
    stale:
      "Draft changed or removed. Reopen review and check the register before entering it again.",

    selectDraft: "Include in batch",
    sendSelected: "Send selected",
    sync: "Uploads this review",
    pendingUpload: "Pending",
    failedUpload: "Failed",
    complete: "Completed",
    cleanupNeeded: "Accepted · cleanup pending",
    interrupted: "Stopped · check register",
    sending: "Sending…",
    attention: "Show drafts needing attention",
    showAll: "Show all drafts",
    round: "Inspection round",
    select:
      "Select an asset on the register, then add it here. Repeat for each stop before going offline.",
    add: "Add to round",
    removeAsset: "Remove from round",
    begin: "Start offline round",
    current: "Asset to inspect",
    kind: "Record type",
    breakdown: "Offline breakdown",
    local:
      "Saving on this device does not notify anyone. Reconnect and send the report after review.",
    incidentCheck:
      "Check the category, description, observation time and evidence.",
    inspect: "Offline inspection",
    inspectionHint:
      "Check the asset code before saving. Reconnect to review and send each draft. Clearing browser storage deletes pending drafts.",
    inspectionCheck:
      "Check the condition, findings, readings and record code. Observation time must not be in the future.",
    observationInvalid:
      "Report rejected. Check the asset and observation details before retrying.",
    field: "Field mode",
    pending: "Pending drafts",
    full: "Draft limit reached. Send reviewed drafts online before saving more. Keep any unsaved form open.",
    quota:
      "Draft not saved. Free device space without clearing site data, then try again.",
    failed:
      "Draft not saved. Keep the form open and check browser storage access.",
    recheck: "Recheck drafts",
    check: "Check all fields. Names cannot be blank.",
    damaged:
      "Draft could not be verified. It remains on this device. Contact your operator if rechecking fails.",
    save: "Save on device",
    done: "Finish collection",
    saved: "Draft saved on this device.",
    review: "Review drafts",
    retry: "Upload interrupted. Retrying this draft…",
    stop: "Stop upload",
    stopped:
      "Upload stopped. The register may have received it. Check the register and retry from this same draft.",
    cleanup:
      "The register accepted this draft, but the device could not remove it. Check the register and retry from this same draft to finish.",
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
    edit: "Hariri rasimu",
    cancel: "Ghairi",
    saveChanges: "Hifadhi mabadiliko",
    locked:
      "Hali ya utumaji haijulikani. Kagua rejista na ujaribu tena bila kubadili rasimu.",
    stale:
      "Rasimu imebadilishwa au kufutwa. Kagua rasimu tena na uhakiki rejista kabla ya kuingiza taarifa upya.",

    selectDraft: "Jumuisha kwenye kundi",
    sendSelected: "Tuma zilizochaguliwa",
    sync: "Utumaji katika ukaguzi huu",
    pendingUpload: "Zinasubiri",
    failedUpload: "Zimeshindwa",
    complete: "Zimekamilika",
    cleanupNeeded: "Imepokelewa · bado ipo kwenye kifaa",
    interrupted: "Imesimamishwa · kagua rejista",
    sending: "Inatumwa…",
    attention: "Onyesha rasimu zinazohitaji uangalizi",
    showAll: "Onyesha rasimu zote",
    round: "Ziara ya ukaguzi",
    select:
      "Chagua kifaa kwenye rejista, kisha ukiongeze hapa. Rudia kwa kila kifaa kabla ya kuondoka mtandaoni.",
    add: "Ongeza kwenye ziara",
    removeAsset: "Ondoa kwenye ziara",
    begin: "Anza ziara nje ya mtandao",
    current: "Kifaa cha kukagua",
    kind: "Aina ya rekodi",
    breakdown: "Hitilafu nje ya mtandao",
    local:
      "Kuhifadhi kwenye kifaa hakumtumi mtu yeyote taarifa. Unganisha tena na utume ripoti baada ya kuikagua.",
    incidentCheck: "Kagua aina ya hitilafu, maelezo, muda na ushahidi.",
    inspect: "Ukaguzi nje ya mtandao",
    inspectionHint:
      "Hakikisha msimbo wa kifaa kabla ya kuhifadhi. Unganisha tena ili ukague na kutuma kila rasimu. Kufuta data ya kivinjari huondoa rasimu.",
    inspectionCheck:
      "Kagua hali, matokeo, vipimo na msimbo wa rekodi. Usitumie muda ujao.",
    observationInvalid:
      "Ripoti imekataliwa. Kagua kifaa na taarifa za ripoti kabla ya kujaribu tena.",
    field: "Hali ya kazi ya nje",
    pending: "Rasimu zinazosubiri",
    full: "Umefikia kikomo cha rasimu. Tuma rasimu zilizokaguliwa mtandaoni kabla ya kuhifadhi nyingine. Acha fomu ambayo haijahifadhiwa wazi.",
    quota:
      "Rasimu haijahifadhiwa. Ongeza nafasi kwenye kifaa bila kufuta data ya tovuti, kisha jaribu tena.",
    failed:
      "Rasimu haijahifadhiwa. Acha fomu wazi na ukague ruhusa za hifadhi ya kivinjari.",
    recheck: "Kagua rasimu tena",
    check: "Kagua sehemu zote. Majina hayawezi kuwa tupu.",
    damaged:
      "Rasimu haijathibitishwa. Bado iko kwenye kifaa hiki. Wasiliana na msimamizi ikiwa ukaguzi utashindwa tena.",
    save: "Hifadhi kwenye kifaa",
    done: "Maliza ukusanyaji",
    saved: "Rasimu imehifadhiwa kwenye kifaa hiki.",
    review: "Kagua rasimu",
    retry: "Utumaji umekatizwa. Tunajaribu kutuma rasimu tena…",
    stop: "Simamisha utumaji",
    stopped:
      "Utumaji umesimamishwa. Huenda rejista imepokea rasimu. Kagua rejista na ujaribu tena kwa kutumia rasimu ileile.",
    cleanup:
      "Rejista imepokea rasimu lakini kifaa hakikuweza kuifuta. Kagua rejista na ujaribu tena kwa kutumia rasimu ileile ili kukamilisha.",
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
  const [pending, setPending] = useState(capture.pending);
  const [target, setTarget] = useState(capture.targets?.[0]);
  const [kind, setKind] = useState<"inspection" | "incident">("inspection");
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
    mutationFn: (data: FormData) => store(capture, data, target, kind),
    onError: (error) => {
      if (error.message === "full") setPending(draftLimit);
    },
  });
  return (
    <section className="workspace">
      <h1>
        {target
          ? (kind === "incident" ? t.breakdown : t.inspect) +
            " · " +
            target.code
          : t.field}{" "}
        · {capture.name}
      </h1>
      <p>{online ? t.online : t.offline}</p>
      {capture.targets && capture.targets.length > 1 && (
        <label>
          {t.current}
          <select
            value={target?.assetId}
            disabled={save.isPending}
            onChange={(event) => {
              const next = capture.targets?.find(
                (asset) => asset.assetId === event.currentTarget.value,
              );
              if (!next || (dirty && !confirm(t.leave))) return;
              save.reset();
              setDirty(false);
              setTarget(next);
            }}
          >
            {capture.targets.map((asset, index) => (
              <option key={asset.assetId} value={asset.assetId}>
                {index + 1} · {asset.code}
              </option>
            ))}
          </select>
        </label>
      )}
      {target && (
        <label>
          {t.kind}
          <select
            value={kind}
            disabled={save.isPending}
            onChange={(event) => {
              if (dirty && !confirm(t.leave)) return;
              save.reset();
              setDirty(false);
              setKind(
                event.currentTarget.value === "incident"
                  ? "incident"
                  : "inspection",
              );
            }}
          >
            <option value="inspection">{t.inspect}</option>
            <option value="incident">{t.breakdown}</option>
          </select>
        </label>
      )}
      {kind === "incident" && <p role="status">{t.local}</p>}
      <p>{target ? t.inspectionHint : t.hint}</p>
      <p>
        {t.pending} · {pending}/{draftLimit}
      </p>
      {pending >= draftLimit && <p role="alert">{t.full}</p>}
      <form
        key={kind + target?.assetId}
        autoComplete="off"
        onChange={() => {
          setDirty(true);
          save.reset();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          save.mutate(new FormData(form), {
            onSuccess: (count) => {
              setPending(count);
              form.reset();
              setDirty(false);
            },
          });
        }}
      >
        <fieldset className="assetform" disabled={save.isPending}>
          {(dirty || pending < draftLimit) &&
            (target ? (
              <ObservationFields
                kind={kind === "incident" ? "incidents" : "inspections"}
                lang={lang}
              />
            ) : (
              <AssetFields t={copy[lang]} />
            ))}
          <div className="actions">
            <button
              disabled={!dirty && pending >= draftLimit}
              className="primary focus-visible:underline"
            >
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
      {save.isError && save.error.message !== "full" && (
        <p role="alert">
          {save.error.message === "invalid"
            ? target
              ? kind === "incident"
                ? t.incidentCheck
                : t.inspectionCheck
              : t.check
            : save.error.name === "QuotaExceededError"
              ? t.quota
              : t.failed}
        </p>
      )}
    </section>
  );
}

type Item = Awaited<ReturnType<typeof readDrafts>>[number] & {
  selected?: boolean;
  outcome?: "failedUpload" | "interrupted" | "cleanupNeeded";
};
export function DraftQueue({
  user,
  org,
  lang,
  refresh,
  target,
}: {
  target?: ObservationTarget;
  user: string;
  org: { id: string; name: string };
  lang: Language;
  refresh: (assetId?: string, endpoint?: "incidents" | "inspections") => void;
}) {
  const t = labels[lang],
    start = useContext(FieldMode);
  const scope = user + "/" + org.id;
  const [round, setRound] = useState<ObservationTarget[]>([]);
  const [items, setItems] = useState<Item[] | null>(null);
  const reviewKey = useRef<CryptoKey | null>(null);

  function clearReview() {
    reviewKey.current = null;

    setItems(null);
  }
  function updateRow(row: Item) {
    setItems(
      (current) =>
        current?.map((item) => (item.id === row.id ? row : item)) ?? null,
    );
  }
  const [completed, setCompleted] = useState(0);
  const [attentionOnly, setAttentionOnly] = useState(false);
  const attention = items?.filter((item) => item.outcome) ?? [];
  const filtered = attentionOnly && attention.length > 0;
  const visible = filtered ? attention : items;
  const selected =
    visible?.filter((item) => item.fields && item.selected) ?? [];
  const failed = attention.filter(
    (item) => item.outcome === "failedUpload",
  ).length;
  const cleanup = attention.filter(
    (item) => item.outcome === "cleanupNeeded",
  ).length;
  const pending =
    items?.filter(
      (item) =>
        item.fields && (!item.outcome || item.outcome === "interrupted"),
    ).length ?? 0;
  const upload = useRef<AbortController | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const reviewVersion = useRef(0);
  useEffect(() => {
    function closeReview() {
      reviewVersion.current++;
      clearReview();
      upload.current?.abort();
    }
    function onVisibility() {
      if (document.hidden) closeReview();
    }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", closeReview);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", closeReview);
      reviewVersion.current++;
      upload.current?.abort();
    };
  }, [scope]);
  async function uploadDraft(item: Item, signal: AbortSignal) {
    if (!item.fields) throw Error();
    const observation = "assetId" in item.fields ? item.fields : null;
    const endpoint = observation
      ? "incident" in observation
        ? "incidents"
        : "inspections"
      : undefined;
    const payload = observation
      ? "incident" in observation
        ? observation.incident
        : observation.inspection
      : item.fields;
    const token = document.cookie
      .split("; ")
      .find((v) => v.startsWith("csrftoken="))
      ?.split("=")[1];
    const key = reviewKey.current;
    if (!token || !key) throw Error();
    const locked = await revise(item, key, item.fields, "lock");
    updateRow({ ...item, ...locked });
    let retried = false;

    try {
      await sendDraft(
        "/api/v1/organizations/" +
          org.id +
          "/assets/" +
          (observation ? observation.assetId + "/" + endpoint + "/" : ""),
        {
          "Content-Type": "application/json",
          "X-CSRFToken": token,
          "X-Draft-Owner": user,
          "Idempotency-Key": item.id,
        },
        JSON.stringify(payload),
        signal,
        () => {
          retried = true;
          setRetrying(true);
        },
      );
    } catch (error) {
      if (signal.aborted) throw Error("stopped", { cause: error });
      if (
        item.editable &&
        !retried &&
        error instanceof Error &&
        error.message === "invalid"
      )
        updateRow(await revise(locked, key, item.fields, "unlock"));
      if (observation && error instanceof Error && error.message === "invalid")
        throw Error("observationInvalid", { cause: error });
      throw error;
    } finally {
      setRetrying(false);
    }
    try {
      await replaceDraft(locked);
    } catch (error) {
      refresh(observation?.assetId, endpoint);
      throw Error("cleanup", { cause: error });
    }

    setCompleted((count) => count + 1);

    setItems((current) => current?.filter((i) => i.id !== item.id) ?? null);
    refresh(observation?.assetId, endpoint);
  }

  const action = useMutation({
    retry: false,
    networkMode: "always",
    gcTime: 0,
    mutationFn: async (
      op:
        | { targets?: ObservationTarget[] }
        | "review"
        | { batch: Item[] }
        | { discard: Item },
    ) => {
      if (typeof op === "object" && !("batch" in op) && !("discard" in op)) {
        const key = await access(user, org.id, "encrypt");
        const pending = await drafts.where({ scope }).count();
        if (pending >= draftLimit) throw Error("full");
        return () =>
          start({ targets: op.targets, scope, key, name: org.name, pending });
      }
      if (op === "review") {
        const version = reviewVersion.current;
        const key = await access(user, org.id, "decrypt");
        const rows = await readDrafts(scope, key);
        if (version === reviewVersion.current && !document.hidden) {
          reviewKey.current = key;
          setItems(rows);
          setCompleted(0);
          setAttentionOnly(false);
        }
        return;
      }
      if ("discard" in op) {
        await replaceDraft(op.discard);
        setItems(
          (current) =>
            current?.filter((item) => item.id !== op.discard.id) ?? null,
        );
        setAttentionOnly(false);
        return;
      }
      const controller = new AbortController();
      upload.current = controller;
      let rejected: Error | undefined;
      try {
        for (const draft of op.batch) {
          if (controller.signal.aborted) throw Error("stopped");
          setSending(draft.id);
          try {
            await uploadDraft(draft, controller.signal);
          } catch (cause) {
            const error = cause instanceof Error ? cause : Error("failed");
            const outcome =
              error.message === "cleanup"
                ? "cleanupNeeded"
                : error.message === "stopped"
                  ? "interrupted"
                  : "failedUpload";
            setItems(
              (current) =>
                current?.map((item) =>
                  item.id === draft.id
                    ? {
                        ...item,
                        outcome:
                          item.outcome === "cleanupNeeded"
                            ? item.outcome
                            : outcome,
                        selected: false,
                      }
                    : item,
                ) ?? null,
            );

            if (
              error.message !== "invalid" &&
              error.message !== "observationInvalid"
            )
              throw error;
            rejected = error;
          }
        }
        if (rejected) throw rejected;
      } finally {
        upload.current = null;
        setSending(null);
        setAttentionOnly(false);
      }
    },
    onError: (error) => {
      if (error.message === "stale") clearReview();
    },
    onSuccess: (apply) => apply?.(),
  });
  return (
    <fieldset disabled={action.isPending}>
      {sending && items && (
        <legend>
          <button type="button" onClick={() => upload.current?.abort()}>
            {t.stop}
          </button>
        </legend>
      )}
      <div className="draft-tools">
        <button
          className="focus-visible:underline"
          onClick={() => action.mutate({})}
        >
          {t.field}
        </button>
        {target && (
          <button
            type="button"
            onClick={() => action.mutate({ targets: [target] })}
          >
            {t.inspect} · {target.code}
          </button>
        )}
        <button
          onClick={() => {
            if (items) {
              clearReview();
              action.reset();
            } else action.mutate("review");
          }}
        >
          {items ? t.close : t.review}
        </button>
        <details className="inspection-round">
          <summary>
            {t.round} · {round.length}/{draftLimit}
          </summary>
          <p>{t.select}</p>
          <div className="actions">
            <button
              type="button"
              disabled={
                !target ||
                round.length >= draftLimit ||
                round.some((asset) => asset.assetId === target.assetId)
              }
              onClick={() => target && setRound([...round, target])}
            >
              {t.add}
              {target && " · " + target.code}
            </button>
            <button
              type="button"
              className="primary"
              disabled={!round.length}
              onClick={() => action.mutate({ targets: round })}
            >
              {t.begin}
            </button>
          </div>
          {round.length > 0 && (
            <ol>
              {round.map((asset) => (
                <li key={asset.assetId}>
                  <button
                    type="button"
                    onClick={() =>
                      setRound(
                        round.filter((item) => item.assetId !== asset.assetId),
                      )
                    }
                  >
                    {t.removeAsset} · {asset.code}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </details>
      </div>
      {items && (
        <section className="sync-review" aria-label={t.sync}>
          <h3 tabIndex={-1} ref={focusOnMount}>
            {t.sync}
          </h3>
          <dl aria-live="polite" aria-atomic="true">
            <div>
              <dt>{t.pendingUpload}</dt>
              <dd>{pending}</dd>
            </div>
            <div>
              <dt>{t.failedUpload}</dt>
              <dd>{failed}</dd>
            </div>
            <div>
              <dt>{t.complete}</dt>
              <dd>{completed}</dd>
            </div>
          </dl>
          {cleanup > 0 && (
            <p>
              {t.cleanupNeeded} · {cleanup}
            </p>
          )}
          {items.some((item) => item.fields) && (
            <button
              className="primary"
              type="button"
              disabled={!selected.length}
              onClick={() => action.mutate({ batch: selected })}
            >
              {t.sendSelected} · {selected.length}
            </button>
          )}
          {attention.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setItems(items.map((item) => ({ ...item, selected: false })));
                setAttentionOnly(!filtered);
              }}
            >
              {filtered ? t.showAll : t.attention} ·{" "}
              {filtered
                ? items.filter((item) => item.fields).length
                : attention.length}
            </button>
          )}
        </section>
      )}
      {retrying && <p role="status">{t.retry}</p>}
      {action.isError && (
        <p role="alert">
          {action.error.message === "stale"
            ? t.stale
            : action.error.message === "stopped"
              ? t.stopped
              : action.error.message === "cleanup"
                ? t.cleanup
                : action.error.message === "observationInvalid"
                  ? t.observationInvalid
                  : action.error.message === "invalid"
                    ? t.invalid
                    : action.error.message === "full"
                      ? t.full
                      : t.error}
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
              clearReview();
              action.mutate("review");
            }}
          >
            {t.recheck}
          </button>
        </>
      )}
      {visible?.map((row) => {
        const { id, fields, outcome, selected: checked } = row;
        const titleId = "draft-title-" + id;
        return fields ? (
          <div key={id} className="detail">
            {"assetId" in fields ? (
              <ObservationReview titleId={titleId} draft={fields} lang={lang} />
            ) : (
              <>
                {" "}
                <strong id={titleId}>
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
              </>
            )}
            <div>
              <p className={outcome ? "sync-warning" : "sync-label"}>
                {sending === id ? t.sending : t[outcome ?? "pendingUpload"]}
              </p>
              <label className="batch-choice">
                <input
                  type="checkbox"
                  checked={Boolean(checked)}
                  onChange={(event) => {
                    const selected = event.currentTarget.checked;
                    setItems(
                      (current) =>
                        current?.map((item) =>
                          item.id === id ? { ...item, selected } : item,
                        ) ?? null,
                    );
                  }}
                />
                {t.selectDraft} · {fields.code}
              </label>
              {row.editable ? (
                <button
                  aria-describedby={titleId}
                  type="button"
                  onClick={() => {
                    if (reviewKey.current)
                      start({
                        row: { id: row.id, scope, iv: row.iv, fields },
                        key: reviewKey.current,
                        name: org.name,
                      });
                  }}
                >
                  {t.edit}
                </button>
              ) : (
                !sending && <p>{t.locked}</p>
              )}
              <button
                aria-describedby={titleId}
                onClick={() => action.mutate({ batch: [row] })}
              >
                {t.send}
              </button>
              <button
                aria-describedby={titleId}
                onClick={() => {
                  if (confirm(t.confirm)) action.mutate({ discard: row });
                }}
              >
                {t.remove}
              </button>
            </div>
          </div>
        ) : null;
      })}
    </fieldset>
  );
}

export function DraftEditor({
  correction,
  lang,
  online,
}: {
  correction: Correction;
  lang: Language;
  online: boolean;
}) {
  const t = labels[lang],
    finish = useContext(FieldMode);
  const { row, key } = correction;
  useEffect(() => {
    function close() {
      finish(null);
    }
    function onVisibility() {
      if (document.hidden) close();
    }
    window.addEventListener("pagehide", close);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", close);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [finish]);
  const edit = useMutation({
    networkMode: "always",
    gcTime: 0,
    retry: false,
    mutationFn: (form: FormData) => revise(row, key, row.fields, form),
  });
  const editAlert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (edit.error) editAlert.current?.focus();
  }, [edit.error]);
  if (edit.isSuccess)
    return (
      <section className="workspace">
        <p id="draft-saved">{t.saved}</p>
        <button
          ref={focusOnMount}
          aria-describedby="draft-saved"
          onClick={() => finish(null)}
        >
          {t.done}
        </button>
      </section>
    );
  const fields = row.fields;
  const incident = "incident" in fields;
  return (
    <section className="workspace">
      <p>{online ? t.online : t.offline}</p>
      <form
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault();
          edit.mutate(new FormData(event.currentTarget));
        }}
      >
        <h1 tabIndex={-1} ref={focusOnMount}>
          {t.edit} · {fields.code} · {correction.name}
        </h1>
        {edit.isError && (
          <p role="alert" tabIndex={-1} ref={editAlert}>
            {edit.error.message === "invalid"
              ? incident
                ? t.incidentCheck
                : "inspection" in fields
                  ? t.inspectionCheck
                  : t.check
              : edit.error.message === "stale"
                ? t.stale
                : t.failed}
          </p>
        )}
        <fieldset className="assetform" disabled={edit.isPending}>
          {"assetId" in fields ? (
            <ObservationFields
              lang={lang}
              kind={incident ? "incidents" : "inspections"}
              initial={incident ? fields.incident : fields.inspection}
            />
          ) : (
            <AssetFields t={copy[lang]} initial={fields} />
          )}
          <div className="actions">
            <button className="primary">{t.saveChanges}</button>
            <button type="button" onClick={() => finish(null)}>
              {t.cancel}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

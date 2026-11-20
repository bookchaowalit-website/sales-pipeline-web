"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AppFoot, AppTop, ListButton, Pill, type Tone } from "@/components/app-shell";
import { cleanNote, countByStage, MAX_NOTE, moveDeal, nextStage, parseDeals, pipelineTotal, SEED as seed, STAGES as stages, updateNotes, type Deal, type Stage } from "@/lib/deals";
import { useStoredState } from "@/lib/use-stored-state";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "THB", maximumFractionDigits: 0 });

/** Stage pill tints: the pill always carries the stage name, so colour is never the only signal. */
export const STAGE_TONE: Record<Stage, Tone> = { Listen: "grey", Shape: "amber", Propose: "amber", Close: "green" };

type Filter = "All" | Stage;

export default function Home() {
  const [deals, setDeals] = useStoredState("sales-pipeline-deals-v1", seed, parseDeals);
  const [noteDraft, setNoteDraft] = useState("");
  const [blockerDraft, setBlockerDraft] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [selectedId, setSelectedId] = useState("d-01");
  const [stage, setStage] = useState<Filter>("All");
  // The register as it was before Reset sample, kept for a few seconds so Undo can put it back.
  const [beforeReset, setBeforeReset] = useState<Deal[] | null>(null);
  const briefRef = useRef<HTMLElement>(null);
  const briefTitleRef = useRef<HTMLHeadingElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const [toastFocused, setToastFocused] = useState(false);
  // Focus that has to wait until React has rendered the new content (the next deal's title, the full list).
  const focusAfterRender = useRef<"brief" | "list" | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = deals.find((deal) => deal.id === selectedId) ?? deals[0];
  const visible = useMemo(() => deals.filter((deal) => stage === "All" || deal.stage === stage), [deals, stage]);
  const counts = countByStage(deals);
  const upcoming = selected ? nextStage(selected.stage) : null;
  const visibleTotal = pipelineTotal(visible);

  // The Undo toast closes 6 s after Reset sample, but never while it holds focus.
  useEffect(() => {
    if (!beforeReset || toastFocused) return;
    const timer = window.setTimeout(() => setBeforeReset(null), 6000);
    return () => window.clearTimeout(timer);
  }, [beforeReset, toastFocused]);
  // While the toast shows, reserve its height so no focused control hides behind it (App shell rule).
  const toastShown = beforeReset !== null;
  useLayoutEffect(() => {
    const toast = toastRef.current;
    if (!toastShown || !toast) return;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--as-toast-space", `${toast.offsetHeight + 32}px`);
    return () => { rootStyle.removeProperty("--as-toast-space"); };
  }, [toastShown]);

  // Runs after every commit; only acts when a handler asked for focus to move once the DOM is up to date.
  useEffect(() => {
    const target = focusAfterRender.current;
    if (!target) return;
    focusAfterRender.current = null;
    if (target === "brief") focusBrief();
    else listRef.current?.querySelector<HTMLButtonElement>(".dd-row-button")?.focus();
  });

  function focusBrief() {
    // On a phone the brief sits under the list: bring it into view and move focus to its title.
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    briefRef.current?.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "start" });
    briefTitleRef.current?.focus({ preventScroll: true });
  }
  function select(deal: Deal) {
    // The same deal: the title already shows it, so focus now (React skips a render with no change).
    if (deal.id === selected?.id) { focusBrief(); return; }
    focusAfterRender.current = "brief";
    setSelectedId(deal.id);
    setNoteDraft("");
    setBlockerDraft("");
  }
  function showAll() {
    focusAfterRender.current = "list";
    setStage("All");
  }
  // A save after Reset ends the Undo window, so Undo can never write the old register over new work.
  function closeUndo() {
    setBeforeReset(null);
    setToastFocused(false);
  }
  const move = (direction: 1 | -1) => {
    if (!selected) return;
    const target = direction === 1 ? upcoming : stages[stages.indexOf(selected.stage) - 1];
    setDeals((current) => moveDeal(current, selected.id, direction));
    closeUndo();
    setAnnouncement(`${selected.company} moved to ${target}.`);
  };
  const recordNext = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !cleanNote(noteDraft)) return;
    // Saving the text that is already there changes nothing, so it must not cost the Reset Undo.
    if (cleanNote(noteDraft) === selected.next) { setNoteDraft(""); setAnnouncement(`Next action unchanged for ${selected.company}.`); return; }
    setDeals((current) => updateNotes(current, selected.id, { next: noteDraft }));
    closeUndo();
    setNoteDraft("");
    setAnnouncement(`Next action recorded for ${selected.company}.`);
  };
  const recordBlocker = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !cleanNote(blockerDraft)) return;
    if (cleanNote(blockerDraft) === selected.blocker) { setBlockerDraft(""); setAnnouncement(`Blocker unchanged for ${selected.company}.`); return; }
    setDeals((current) => updateNotes(current, selected.id, { blocker: blockerDraft }));
    closeUndo();
    setBlockerDraft("");
    setAnnouncement(`Blocker updated for ${selected.company}.`);
  };
  function reset(viaKeyboard: boolean) {
    // A second Reset while Undo is still open keeps the first snapshot: the user's own register.
    setBeforeReset((snapshot) => snapshot ?? deals);
    setDeals(seed);
    setAnnouncement("Sample register restored. Undo is available for a few seconds.");
    if (viaKeyboard) window.setTimeout(() => undoRef.current?.focus(), 0);
  }
  function undoReset() {
    if (!beforeReset) return;
    setDeals(beforeReset);
    setBeforeReset(null);
    setToastFocused(false);
    setAnnouncement("Your notes and stages are back.");
    resetRef.current?.focus();
  }

  const title = stage === "All" ? "All deals" : stage;
  const lists: { value: Filter; tone?: Tone }[] = [{ value: "All" }, ...stages.map((item) => ({ value: item, tone: STAGE_TONE[item] }))];

  return (
    <div className="as">
      <a className="as-skip" href="#main">Skip to content</a>
      <AppTop name="Deal Desk" tagline="Keep the next move visible" />

      <div className="as-body">
        <aside className="as-side" aria-label="Stages">
          <h2>Stages</h2>
          <ul className="as-lists">
            {lists.map(({ value, tone }) => (
              <ListButton key={value} label={value === "All" ? "All deals" : value} count={value === "All" ? deals.length : counts[value]} tone={tone} current={stage === value} onSelect={() => setStage(value)} />
            ))}
          </ul>
        </aside>

        <main id="main" className="as-main">
          <div className="as-head">
            <div>
              <h1>{title}</h1>
              <p aria-live="polite">{visible.length} {visible.length === 1 ? "deal" : "deals"} · {currency.format(visibleTotal)} sample pipeline value</p>
            </div>
          </div>

          {visible.length ? (
            <ul ref={listRef} className="as-list" aria-label={title}>
              {visible.map((deal) => (
                <li className="as-row dd-row" key={deal.id}>
                  <button type="button" className="dd-row-button" aria-pressed={selected?.id === deal.id} onClick={() => select(deal)}>
                    <span className="dd-row-text">
                      <strong>{deal.company}</strong>
                      <span>{deal.contact} · {currency.format(deal.value)} · open {deal.age}</span>
                    </span>
                    <Pill tone={STAGE_TONE[deal.stage]}>{deal.stage}</Pill>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="as-list as-empty">
              <strong>No deals at {title}</strong>
              Move a deal forward from its brief, or pick All deals to see the whole register.
              <div className="dd-empty-action"><button type="button" className="as-plain" onClick={showAll}>Show all deals</button></div>
            </div>
          )}

          {selected ? (
            <section ref={briefRef} className="as-composer dd-brief" aria-labelledby="brief-title">
              <div>
                <p className="as-eyebrow">Selected deal</p>
                <h2 id="brief-title" ref={briefTitleRef} tabIndex={-1}>{selected.company}</h2>
                <p className="dd-brief-meta">{selected.contact} · {currency.format(selected.value)} expected value</p>
              </div>
              <ol className="dd-stages" aria-label="Stage progress">
                {stages.map((item) => {
                  const index = stages.indexOf(item);
                  const at = stages.indexOf(selected.stage);
                  const state = index < at ? "done" : index === at ? "current" : "todo";
                  return <li key={item} data-state={state} aria-current={state === "current" ? "step" : undefined}>{item}{state === "done" ? <span className="as-sr"> (done)</span> : null}</li>;
                })}
              </ol>
              <dl className="dd-facts">
                <div><dt>Next action</dt><dd>{selected.next}</dd></div>
                <div><dt>Blocker</dt><dd>{selected.blocker}</dd></div>
              </dl>
              <form className="dd-form" onSubmit={recordNext}>
                <label className="as-field" htmlFor="next-action">Record the next action
                  <input id="next-action" value={noteDraft} maxLength={MAX_NOTE} autoComplete="off" onChange={(event) => setNoteDraft(event.target.value)} placeholder={selected.next} />
                </label>
                <button type="submit" className="as-plain dd-save" disabled={!cleanNote(noteDraft)}>Save next action</button>
              </form>
              <form className="dd-form" onSubmit={recordBlocker}>
                <label className="as-field" htmlFor="blocker-note">Update the blocker
                  <input id="blocker-note" value={blockerDraft} maxLength={MAX_NOTE} autoComplete="off" onChange={(event) => setBlockerDraft(event.target.value)} placeholder={selected.blocker} />
                </label>
                <button type="submit" className="as-plain dd-save" disabled={!cleanNote(blockerDraft)}>Save blocker</button>
              </form>
              <div className="as-composer-foot">
                {selected.stage !== "Listen" ? <button className="as-plain" type="button" onClick={() => move(-1)}>Step back a stage</button> : <span />}
                <button className="as-button" type="button" onClick={() => move(1)} disabled={!upcoming}>{upcoming ? `Move to ${upcoming}` : "At the close line"}</button>
              </div>
            </section>
          ) : null}

          <p className="as-note">
            Sample deal data, saved in this browser only. This desk does not send email, create a forecast, or connect to a CRM.
          </p>
          <div className="as-actions-row dd-reset-row">
            <button ref={resetRef} type="button" className="as-plain as-danger" onClick={(event) => reset(event.detail === 0)}>Reset sample data</button>
          </div>
        </main>
      </div>

      <p className="as-sr" role="status" aria-live="polite">{announcement}</p>
      {beforeReset ? (
        <div
          ref={toastRef}
          className="as-toast"
          role="group"
          aria-label="Undo reset"
          onFocus={() => setToastFocused(true)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setToastFocused(false); }}
          onKeyDown={(event) => { if (event.key === "Escape") { closeUndo(); resetRef.current?.focus(); } }}
        >
          <span>Sample data restored</span>
          <button ref={undoRef} type="button" className="as-plain" onClick={undoReset}>Undo</button>
        </div>
      ) : null}

      <AppFoot source="https://github.com/bookchaowalit-website/sales-pipeline-web" />
    </div>
  );
}

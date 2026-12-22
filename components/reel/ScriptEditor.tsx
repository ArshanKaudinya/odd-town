"use client";
import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api } from "@/convex/_generated/api";
import type { Narrator } from "@/convex/narrators";
import { useAttempt } from "@/lib/attempt";
import { addAfter, problemWith, scriptSaver, tallyOf, type DraftLine } from "@/lib/script-draft";
import { STYLE_CARDS } from "@/lib/styles";
import type { Style } from "../../render/src/style-names.ts";
import { LIMITS } from "../../render/src/story-spec.ts";
import { Alert } from "../Alert";
import { BlurredScenes } from "../BlurredScenes";
import { MakeButton } from "./MakeButton";
import { NarratorPicker } from "../NarratorPicker";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel, Story } from "./ReelView";
import { narratorName } from "./ScriptLines";
import { StylePicker } from "../StylePicker";

const [FEWEST_LINES, MOST_LINES] = LIMITS.lines;
const PAUSE_BEFORE_SAVING_MS = 600;

export const ScriptEditor = ({ reel, story, visitor }: { reel: Reel; story: Story; visitor: string }) => {
  const { id: reelId, forOwner } = reel;
  const saveScript = useMutation(api.reels.saveScript);
  const make = useMutation(api.reels.make);
  const rewrite = useMutation(api.reels.rewrite);
  const choose = useMutation(api.reels.choose).withOptimisticUpdate((store, { visitor, reelId, style, narrator }) => {
    const query = { visitor, address: reelId };
    const shown = store.getQuery(api.reels.watch, query);
    if (shown) store.setQuery(api.reels.watch, query, { ...shown, style: style ?? shown.style, narrator: narrator ?? shown.narrator });
  });
  const request = useAttempt();
  const { attempt: attemptSave, problem: saveProblem } = useAttempt();

  const [draft, setDraft] = useState<readonly DraftLine[]>(() => story.lines.map(({ text }, key) => ({ key, text })));
  const [save] = useState(() => scriptSaver(draft, (lines) => saveScript({ visitor, reelId, lines })));
  const list = useRef<HTMLOListElement>(null);
  const limit = problemWith(draft);
  useEffect(() => {
    if (limit) return;
    const timer = setTimeout(() => attemptSave(() => save(draft)), PAUSE_BEFORE_SAVING_MS);
    return () => clearTimeout(timer);
  }, [draft, limit, save, attemptSave]);

  const writeAndFocus = (next: readonly DraftLine[], line: number) => {
    flushSync(() => setDraft(next));
    const field = list.current!.querySelectorAll("textarea")[line]!;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  };
  const add = (after: number) => { if (draft.length < MOST_LINES) writeAndFocus(addAfter(draft, after), after + 1); };
  const canRemove = draft.length > FEWEST_LINES;
  const pick = (choice: { style?: Style; narrator?: Narrator }) => request.attempt(() => choose({ visitor, reelId, ...choice }));

  return (
    <>
      <ReelLayout
        shape="editor" screen={<BlurredScenes />} title={story.title}
        status="Your script is ready. Change anything, then make the reel." alert={request.problem || saveProblem}
      >
        <section aria-labelledby="script">
          {forOwner?.shortened && <p className="ot-aside">Your script was longer than a reel can hold, which is {LIMITS.words[1]} words. The least important lines were left out, and the rest is word for word yours.</p>}
          <div className="ot-meta"><h2 id="script" className="ot-head">Script</h2><span className="ot-small ot-soft">{tallyOf(draft)}</span></div>
          <ol className="ot-lines" ref={list}>
            {draft.map(({ key, text }, line) => (
              <li key={key}>
                <textarea
                  rows={1} value={text} aria-label={`Line ${line + 1}`}
                  onChange={(event) => setDraft(draft.with(line, { key, text: event.target.value.replace(/\n/g, " ") }))}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (event.key === "Enter") {
                      event.preventDefault();
                      add(line);
                    }
                    if (event.key === "Backspace" && !text && canRemove) {
                      event.preventDefault();
                      writeAndFocus(draft.toSpliced(line, 1), Math.max(0, line - 1));
                    }
                  }}
                />
                <button type="button" className="ot-icon" aria-label={`Remove line ${line + 1}`} disabled={!canRemove} onClick={() => setDraft(draft.toSpliced(line, 1))}>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 4l10 10M14 4L4 14" /></svg>
                </button>
              </li>
            ))}
          </ol>
          {draft.length < MOST_LINES && <div className="ot-meta"><button type="button" className="ot-link" onClick={() => add(draft.length - 1)}>Add a line</button></div>}
          {limit && <Alert>{limit}</Alert>}
          {forOwner && forOwner.facts.length > 0 && (
            <details className="ot-facts">
              <summary className="ot-link">What was looked up</summary>
              <ul className="ot-notes">{forOwner.facts.map(({ text, url }) => <li key={text}>{text} <a href={url} target="_blank" rel="noreferrer nofollow">{new URL(url).hostname.replace(/^www\./, "")}</a></li>)}</ul>
            </details>
          )}
        </section>
        <div className="ot-rail">
          <StylePicker chosen={reel.style} onChoose={(style) => pick({ style })} />
          <NarratorPicker chosen={reel.narrator} onChoose={(narrator) => pick({ narrator })} />
        </div>
      </ReelLayout>
      <ActionBar
        hint={`${STYLE_CARDS[reel.style].name}, read by ${narratorName(reel)}`}
        links={<button type="button" className="ot-link" disabled={request.busy} onClick={() => request.attempt(() => rewrite({ visitor, reelId }))}>Write a different script</button>}
      >
        <MakeButton
          reelId={reelId} disabled={Boolean(limit) || request.busy}
          onMake={() => request.attempt(async () => {
            await save(draft);
            await make({ visitor, reelId });
          })}
          onSignIn={() => request.attempt(() => save(draft))}
        />
      </ActionBar>
    </>
  );
};

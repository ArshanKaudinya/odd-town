"use client";
import { useMutation } from "convex/react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api } from "@/convex/_generated/api";
import type { Narrator } from "@/convex/narrators";
import { useAttempt } from "@/lib/attempt";
import { addAfter, tallyOf, type DraftLine } from "@/lib/script-draft";
import { STYLE_CARDS } from "@/lib/styles";
import { unsavedScript } from "@/lib/unsaved-script";
import { useScriptDraft } from "@/lib/use-script-draft";
import type { Style } from "../../render/src/style-names.ts";
import { LIMITS } from "../../render/src/story-spec.ts";
import { Alert } from "../Alert";
import { BlurredScenes } from "../BlurredScenes";
import { DeliberateButton } from "../DeliberateButton";
import { Actions } from "./Actions";
import { removing, rewriting } from "./endings";
import { MakeButton } from "./MakeButton";
import { NarratorPicker } from "../NarratorPicker";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { AtStage, Story } from "./ReelView";
import { narratorName } from "./ScriptLines";
import { statusOf } from "./status";
import { StylePicker } from "../StylePicker";

const [FEWEST_LINES, MOST_LINES] = LIMITS.lines;

export const ScriptEditor = ({ reel, story, visitor, onRemove }: AtStage & { story: Story }) => {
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
  /** The script as it stands goes into the reel, so nothing may be typed that would be left out. */
  const [making, setMaking] = useState(false);
  const stored = story.lines.map(({ text }) => text);
  const { draft, setDraft, limit, isSaved, save, isContested, keepDraft, takeStored, problem } =
    useScriptDraft(reelId, stored, (lines, editedFrom) => saveScript({ visitor, reelId, lines, editedFrom }));
  const list = useRef<HTMLOListElement>(null);

  const writeAndFocus = (next: readonly DraftLine[], line: number) => {
    flushSync(() => setDraft(next));
    const field = list.current!.querySelectorAll("textarea")[line]!;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  };
  const add = (after: number) => { if (draft.length < MOST_LINES) writeAndFocus(addAfter(draft, after), after + 1); };
  const canRemove = draft.length > FEWEST_LINES;
  const pick = (choice: { style?: Style; narrator?: Narrator }) => request.attempt(() => choose({ visitor, reelId, ...choice }));

  const startAgain = async () => {
    await rewrite({ visitor, reelId });
    unsavedScript.forget(reelId);
  };
  const makeAsWritten = async () => {
    setMaking(true);
    try {
      await save();
      await make({ visitor, reelId });
    } finally { setMaking(false); }
  };

  return (
    <>
      <ReelLayout
        shape="editor" screen={<BlurredScenes />} title={story.title}
        status={statusOf(reel)} alert={request.problem || problem}
      >
        <section aria-labelledby="script">
          {forOwner?.shortened && <p className="ot-aside">Your script was longer than a reel can hold, which is {LIMITS.words[1]} words. The least important lines were left out, and the rest is word for word yours.</p>}
          {isContested && (
            <div className="ot-aside" role="group" aria-labelledby="contested">
              <p id="contested" role="alert">This script was changed somewhere else, and what you see here isn’t saved. Which one do you want?</p>
              <details className="ot-facts">
                <summary className="ot-link">See the other one</summary>
                <ol className="ot-notes">{stored.map((text, i) => <li key={i}>{text}</li>)}</ol>
              </details>
              <div className="ot-either">
                <DeliberateButton className="ot-link" onClick={keepDraft}>Keep this one</DeliberateButton>
                <DeliberateButton className="ot-link" onClick={takeStored}>Use the other one</DeliberateButton>
              </div>
            </div>
          )}
          <div className="ot-meta"><h2 id="script" className="ot-head">Script</h2><p className="ot-small ot-soft ot-tally">{tallyOf(draft)}<br />{isSaved ? "Saved" : "Not saved yet"}</p></div>
          <ol className="ot-lines" ref={list}>
            {draft.map(({ key, text }, line) => (
              <li key={key}>
                <textarea
                  rows={1} value={text} readOnly={making} aria-label={`Line ${line + 1}`}
                  onChange={(event) => setDraft(draft.with(line, { key, text: event.target.value.replace(/\n/g, " ") }))}
                  onKeyDown={(event) => {
                    if (making || event.nativeEvent.isComposing) return;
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
                <button type="button" className="ot-icon" aria-label={`Remove line ${line + 1}`} disabled={!canRemove || making} onClick={() => setDraft(draft.toSpliced(line, 1))}>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 4l10 10M14 4L4 14" /></svg>
                </button>
              </li>
            ))}
          </ol>
          {draft.length < MOST_LINES && <div className="ot-meta"><button type="button" className="ot-link" disabled={making} onClick={() => add(draft.length - 1)}>Add a line</button></div>}
          {limit && <Alert>{limit}</Alert>}
          {forOwner && forOwner.facts.length > 0 && (
            <details className="ot-facts">
              <summary className="ot-link">What was looked up</summary>
              <ul className="ot-notes">{forOwner.facts.map(({ text, url }) => <li key={text}>{text} <a href={url} target="_blank" rel="noreferrer nofollow">{new URL(url).hostname.replace(/^www\./, "")}</a></li>)}</ul>
            </details>
          )}
        </section>
        <div className="ot-rail" inert={making}>
          <StylePicker chosen={reel.style} onChoose={(style) => pick({ style })} />
          <NarratorPicker chosen={reel.narrator} onChoose={(narrator) => pick({ narrator })} />
        </div>
      </ReelLayout>
      <ActionBar
        hint={`${STYLE_CARDS[reel.style].name}, read by ${narratorName(reel)}`}
        links={
          <Actions
            disabled={request.busy} shown={[rewriting(() => request.attempt(startAgain))]}
            more={[removing(reel.stage, () => request.attempt(onRemove))]}
          />
        }
      >
        <MakeButton
          reelId={reelId} isFree={Boolean(forOwner?.nextTryIsFree)} disabled={Boolean(limit) || isContested || request.busy}
          onMake={() => request.attempt(makeAsWritten)}
          onSignIn={() => request.attempt(save)}
        />
      </ActionBar>
    </>
  );
};

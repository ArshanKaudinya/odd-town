"use client";
import { useEffect, useEffectEvent, useState } from "react";
import { flushSync } from "react-dom";
import { linesOf, packUnsaved, problemWith, rebase, saysTheSame, scriptSaver, unpackUnsaved, type DraftLine } from "./script-draft";
import { unsavedScript } from "./unsaved-script";
import { useAttempt } from "./attempt";

const PAUSE_BEFORE_SAVING_MS = 600;
type Send = Parameters<typeof scriptSaver>[1];

/**
 * The edits to a script. They save themselves after a pause, and until then this tab keeps them through a reload.
 * `script` is the stored one, as it is now. If somebody changes that in another tab, it is taken over, or, where there are unsaved edits, `isContested` until the person picks one.
 */
export const useScriptDraft = (reelId: string, script: readonly string[], send: Send) => {
  const [opened] = useState(() => {
    const unsaved = unsavedScript.read(reelId);
    if (unsaved) return unpackUnsaved(unsaved);
    const saved = linesOf(script);
    return { saved, draft: saved };
  });
  const [saved, setSaved] = useState<readonly DraftLine[]>(opened.saved);
  const [draft, setDraft] = useState<readonly DraftLine[]>(opened.draft);
  const [saver, setSaver] = useState(() => scriptSaver(opened.saved, send));
  const [saving, setSaving] = useState(0);
  const { attempt, problem } = useAttempt();
  const limit = problemWith(draft);
  const isSaved = draft === saved;

  const editFrom = (lines: readonly DraftLine[], next: readonly DraftLine[]) => {
    setSaved(lines);
    setDraft(next);
    setSaver(() => scriptSaver(lines, send));
  };
  const takeStored = () => {
    const lines = linesOf(script);
    editFrom(lines, lines);
  };
  const keepDraft = () => editFrom(linesOf(script), rebase(draft, script));
  /** A save of our own changes the stored script a moment before it is known here to have gone through. */
  const isReplaced = !saving && !saysTheSame(saved, script);
  const isContested = isReplaced && !isSaved && !saysTheSame(draft, script);
  if (isReplaced && !isContested) takeStored();

  /** The page knows at once that nothing is unsaved, because leaving for the sign-in page may be the very next thing. */
  const save = async () => {
    setSaving((count) => count + 1);
    try {
      await saver(draft);
      unsavedScript.forget(reelId);
      flushSync(() => setSaved(draft));
    } finally { setSaving((count) => count - 1); }
  };
  const saveIfPossible = useEffectEvent(() => { if (!isSaved && !limit && !isContested) attempt(save); });
  useEffect(() => {
    if (isSaved) return unsavedScript.forget(reelId);
    unsavedScript.keep(reelId, packUnsaved(saved, draft));
    const timer = setTimeout(saveIfPossible, PAUSE_BEFORE_SAVING_MS);
    return () => clearTimeout(timer);
  }, [draft, saved, isSaved, reelId]);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") saveIfPossible(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      saveIfPossible();
    };
  }, []);
  useEffect(() => {
    if (isSaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isSaved]);

  return { draft, setDraft, limit, isSaved, save, isContested, keepDraft, takeStored, problem: isSaved || isContested ? "" : problem };
};

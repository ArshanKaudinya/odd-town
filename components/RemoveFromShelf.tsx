"use client";
import { useState } from "react";
import { useAttempt } from "@/lib/attempt";
import type { ReelSummary } from "@/lib/my-reels";
import { useEscape } from "@/lib/use-escape";
import { useRemoveReel } from "@/lib/use-remove-reel";
import { DeliberateButton } from "./DeliberateButton";

/** Deletes a reel from its place on the shelf. The question covers the picture, so it is clear which reel is meant. */
export const RemoveFromShelf = ({ reel: { id, title }, visitor }: { reel: ReelSummary; visitor: string }) => {
  const remove = useRemoveReel();
  const { attempt, problem, busy } = useAttempt();
  const [step, setStep] = useState<"offered" | "asking" | "declined">("offered");
  const decline = () => setStep("declined");
  useEscape(step === "asking" && !busy, decline);
  if (step !== "asking") return (
    <button type="button" className="ot-bin" autoFocus={step === "declined"} aria-label={`Delete “${title}”`} onClick={() => setStep("asking")}>
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 4.5h12M7 4.5V2.8h4v1.7M4.5 4.5l.7 10.7h7.6l.7-10.7M7.6 7.5v4.7M10.4 7.5v4.7" /></svg>
    </button>
  );
  const question = `sure-${id}`;
  return (
    <div className="ot-binned" role="group" aria-labelledby={question}>
      <p id={question} role={problem ? "alert" : undefined}>{problem || "Delete it for good? This can’t be undone."}</p>
      <DeliberateButton className="ot-link" disabled={busy} onClick={() => attempt(() => remove(visitor, id))}>Delete it</DeliberateButton>
      <DeliberateButton className="ot-link" autoFocus aria-describedby={question} disabled={busy} onClick={decline}>Keep it</DeliberateButton>
    </div>
  );
};

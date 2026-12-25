"use client";
import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useEscape } from "@/lib/use-escape";
import { useFocusAfterChange } from "@/lib/use-focus-after-change";
import { Alert } from "./Alert";

const WORD = "delete";

/** Typing a word takes longer than a second press, which is the point. */
export const DeleteEverything = () => {
  const removeEverything = useMutation(api.account.removeEverything);
  const { attempt, problem, busy } = useAttempt();
  const [step, setStep] = useState<"offered" | "asking" | "declined" | "sent">("offered");
  const [typed, setTyped] = useState("");
  useFocusAfterChange(step);
  const isTyped = typed.trim().toLowerCase() === WORD;
  const decline = () => {
    setTyped("");
    setStep("declined");
  };
  useEscape(step === "asking" && !busy, decline);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (isTyped && (await attempt(() => removeEverything({})))) setStep("sent");
  };
  return (
    <section className="ot-erase" aria-labelledby="erase">
      <h2 id="erase" className="ot-head">Delete everything I’ve made</h2>
      <p className="ot-soft">Your character moves out of the town for good, with their house, their coins and all they have found. The messages you sent us go too.</p>
      <p className="ot-soft">Your sign-in account stays.</p>
      <div role="status">{step === "sent" && <p><b>Everything is being deleted. You can leave this page.</b></p>}</div>
      {(step === "offered" || step === "declined") && <button type="button" className="ot-btn" autoFocus={step === "declined"} onClick={() => setStep("asking")}>Delete everything</button>}
      {step === "asking" && (
        <form className="ot-erase__sure" onSubmit={send}>
          <label htmlFor="erase-word">This can’t be undone. To go ahead, type <b>{WORD}</b>.</label>
          <input id="erase-word" className="ot-field" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={(event) => setTyped(event.target.value)} />
          {problem && <Alert>{problem}</Alert>}
          <div>
            <button type="submit" className="ot-btn" disabled={!isTyped || busy}>Delete everything for good</button>
            <button type="button" className="ot-link" disabled={busy} onClick={decline}>Keep everything</button>
          </div>
        </form>
      )}
    </section>
  );
};

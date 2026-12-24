"use client";
import { useState } from "react";

const OUTCOME_SHOWN_MS = 2000;

/** Opens the device's own share menu, or copies the link where there is none. */
export const ShareButton = ({ title }: { title: string }) => {
  const [outcome, setOutcome] = useState("");
  const copy = async () => {
    setOutcome(await navigator.clipboard.writeText(window.location.href).then(() => "Link copied", () => "Couldn’t copy the link"));
    setTimeout(() => setOutcome(""), OUTCOME_SHOWN_MS);
  };
  const share = async () => {
    try { await navigator.share({ title, url: window.location.href }); } catch (error) {
      const closedWithoutSharing = error instanceof DOMException && error.name === "AbortError";
      if (!closedWithoutSharing) await copy();
    }
  };
  const canShare = "share" in navigator;
  return <button type="button" className="ot-link" onClick={canShare ? share : copy}><span aria-live="polite">{outcome || (canShare ? "Share" : "Copy link")}</span></button>;
};

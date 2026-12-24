"use client";
import { useEffect } from "react";

/** Outlives the page it was on, because the change may be to another page. */
let focused: Element | null = null;

/** Moves to the page's heading when a change of view takes away whatever had the focus, so that a keyboard or screen reader isn't sent back to the top. */
export const useFocusAfterChange = (view: string | undefined) => {
  useEffect(() => {
    const note = ({ target }: FocusEvent) => { focused = target as Element; };
    document.addEventListener("focusin", note);
    return () => document.removeEventListener("focusin", note);
  }, []);
  useEffect(() => {
    const lost = focused && !focused.isConnected && document.activeElement === document.body;
    if (lost) document.querySelector("h1")?.focus({ preventScroll: true });
  }, [view]);
};

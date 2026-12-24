"use client";
import { useEffect, useEffectEvent } from "react";

/** Escape works wherever the keyboard is, because a click beside a button takes it away from all of them. */
export const useEscape = (isListening: boolean, onEscape: () => void) => {
  const escape = useEffectEvent(onEscape);
  useEffect(() => {
    if (!isListening) return;
    const listen = ({ key }: KeyboardEvent) => { if (key === "Escape") escape(); };
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [isListening]);
};

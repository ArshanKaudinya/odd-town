"use client";
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange: () => void) => {
  const query = matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Whether this visitor asked for less motion. */
export const useCalmMotion = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);

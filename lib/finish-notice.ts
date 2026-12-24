"use client";
/** Reels somebody wants to be notified about. Kept in memory, because only an open page can send the notification. */
import { useSyncExternalStore } from "react";

const NONE: readonly string[] = [];
let awaited = NONE;
const listeners = new Set<() => void>();
const change = (next: readonly string[]) => {
  awaited = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useAwaitedReels = () => useSyncExternalStore(subscribe, () => awaited, () => NONE);
export const stopAwaiting = (reelId: string) => change(awaited.filter((id) => id !== reelId));

/** Asks the browser for permission, so call this only when somebody presses a button. Returns whether it was given. */
export const awaitReel = async (reelId: string) => {
  const allowed = (await Notification.requestPermission()) === "granted";
  if (allowed && !awaited.includes(reelId)) change([...awaited, reelId]);
  return allowed;
};

/** Browsers on Android have notifications but refuse to send one from a page. Without permission, trying shows nothing. */
const canSendOne = () => {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  try {
    new Notification("");
    return true;
  } catch { return false; }
};
let supported: boolean | undefined;
export const canNotify = () => (supported ??= canSendOne());

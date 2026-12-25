"use client";
import { useConvexAuth, useMutation } from "convex/react";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { browserStorage } from "./storage";
import { askForPass, hasPass } from "./town-pass";
import { untilAnswered } from "./until-answered";

const TOKEN = "visitor";
const TRIES = 3;
/** Knows the token of this browser, and tells the page once it does. */
const browserToken = (() => {
  const waiting = new Set<() => void>();
  let isAsking = false;
  /** For this visit only. Written down, it would take the place of the pass that could not be asked for. */
  let forNow: string | undefined;
  /** Only somebody with a character has a pass, so on any other page nobody waits for this. */
  const isLost = () => browserStorage.read(TOKEN) === null && !forNow && hasPass();
  const restore = async () => {
    if (isAsking) return;
    isAsking = true;
    let tries = 0;
    try { browserStorage.write(TOKEN, (await untilAnswered(askForPass, () => ++tries === TRIES)) ?? crypto.randomUUID()); }
    catch (error) { console.error("could not ask for the town pass:", error); forNow = crypto.randomUUID(); }
    isAsking = false;
    for (const tell of waiting) tell();
  };
  return {
    subscribe: (tell: () => void) => { waiting.add(tell); return () => waiting.delete(tell); },
    read: () => {
      const known = browserStorage.read(TOKEN) ?? forNow;
      if (known) return known;
      if (isLost()) { void restore(); return null; }
      const created = crypto.randomUUID();
      browserStorage.write(TOKEN, created);
      return created;
    },
  };
})();

/** Set once everything made in this browser is in an account, and gone as soon as somebody visits signed out. */
const CLAIMED = "claimed";
const readClaimed = () => browserStorage.read(CLAIMED) !== null;

const never = () => () => {};
const Visitor = createContext<string | null>(null);
/** The private token of this browser. Null until it is known whose reels to show. */
export const useVisitor = () => useContext(Visitor);

/**
 * Settles who is visiting. After a sign-in, that includes moving this browser's reels and its character into the account.
 * They are moved on every visit; `CLAIMED` only decides whether the page waits for that, so a wrong one can't lose a reel.
 */
export const VisitorProvider = ({ children }: { children: ReactNode }) => {
  const token = useSyncExternalStore(browserToken.subscribe, browserToken.read, () => null);
  const claimedBefore = useSyncExternalStore(never, readClaimed, () => false);
  const { isLoading, isAuthenticated } = useConvexAuth();
  const claim = useMutation(api.reels.claim);
  const claimCharacter = useMutation(api.town.characters.claim);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (isLoading || !token) return;
    if (!isAuthenticated) return browserStorage.remove(CLAIMED);
    const claimAll = async () => {
      while (await claim({ visitor: token }));
      await claimCharacter({ visitor: token });
      browserStorage.write(CLAIMED, "yes");
    };
    claimAll().catch((error) => console.error("could not move this browser's reels:", error)).finally(() => setSettled(true));
  }, [isLoading, isAuthenticated, token, claim, claimCharacter]);
  const mayMissReels = isAuthenticated && !claimedBefore && !settled;
  return <Visitor value={isLoading || mayMissReels ? null : token}>{children}</Visitor>;
};

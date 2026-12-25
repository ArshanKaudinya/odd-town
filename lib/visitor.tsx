"use client";
import { useConvexAuth, useMutation } from "convex/react";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { browserStorage } from "./storage";

const TOKEN = "visitor";
const readToken = () => {
  const known = browserStorage.read(TOKEN);
  if (known) return known;
  const created = crypto.randomUUID();
  browserStorage.write(TOKEN, created);
  return created;
};

/** Set once everything made in this browser is in an account, and gone as soon as somebody visits signed out. */
const CLAIMED = "claimed";
const readClaimed = () => browserStorage.read(CLAIMED) !== null;

const never = () => () => {};
const Visitor = createContext<string | null>(null);
/** The private token of this browser. Null until it is known whose reels to show. */
export const useVisitor = () => useContext(Visitor);

/**
 * Settles who is visiting. After a sign-in, that includes moving this browser's reels into the account.
 * They are moved on every visit; `CLAIMED` only decides whether the page waits for that, so a wrong one can't lose a reel.
 */
export const VisitorProvider = ({ children }: { children: ReactNode }) => {
  const token = useSyncExternalStore(never, readToken, () => null);
  const claimedBefore = useSyncExternalStore(never, readClaimed, () => false);
  const { isLoading, isAuthenticated } = useConvexAuth();
  const claim = useMutation(api.reels.claim);
  const claimResidents = useMutation(api.town.residents.claim);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (isLoading || !token) return;
    if (!isAuthenticated) return browserStorage.remove(CLAIMED);
    const claimAll = async () => {
      while (await claim({ visitor: token }));
      await claimResidents({ visitor: token });
      browserStorage.write(CLAIMED, "yes");
    };
    claimAll().catch((error) => console.error("could not move this browser's reels:", error)).finally(() => setSettled(true));
  }, [isLoading, isAuthenticated, token, claim, claimResidents]);
  const mayMissReels = isAuthenticated && !claimedBefore && !settled;
  return <Visitor value={isLoading || mayMissReels ? null : token}>{children}</Visitor>;
};

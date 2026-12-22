"use client";
import { useConvexAuth, useMutation } from "convex/react";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";

const KEY = "visitor";
const readToken = () => {
  const known = localStorage.getItem(KEY);
  if (known) return known;
  const created = crypto.randomUUID();
  localStorage.setItem(KEY, created);
  return created;
};

const Visitor = createContext<string | null>(null);
/** The private token of this browser. Null until it is known whose reels to show. */
export const useVisitor = () => useContext(Visitor);

/** Settles who is visiting. After a sign-in, that includes moving this browser's reels into the account. */
export const VisitorProvider = ({ children }: { children: ReactNode }) => {
  const token = useSyncExternalStore(() => () => {}, readToken, () => null);
  const { isLoading, isAuthenticated } = useConvexAuth();
  const claim = useMutation(api.reels.claim);
  const [claimed, setClaimed] = useState(false);
  useEffect(() => {
    if (!isAuthenticated || !token) return;
    const claimAll = async () => { while (await claim({ visitor: token })); };
    claimAll().catch((error) => console.error("could not move this browser's reels:", error)).finally(() => setClaimed(true));
  }, [isAuthenticated, token, claim]);
  return <Visitor value={isLoading || (isAuthenticated && !claimed) ? null : token}>{children}</Visitor>;
};

"use client";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { useMutation, useQuery } from "convex/react";
import type { ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { initialOf, nameOf } from "@/lib/account";
import { useAttempt } from "@/lib/attempt";
import { signInLink } from "@/lib/sign-in";
import { useVisitor } from "@/lib/visitor";
import { Alert } from "./Alert";
import { NarratorPicker } from "./NarratorPicker";
import { Notice } from "./Notice";
import { StylePicker } from "./StylePicker";

export const Settings = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuth();
  const visitor = useVisitor();
  const choices = useQuery(api.settings.mine, visitor ? { visitor } : "skip");
  const save = useMutation(api.settings.save).withOptimisticUpdate((store, changed) => {
    for (const { args, value } of store.getAllQueries(api.settings.mine)) if (value) store.setQuery(api.settings.mine, args, { ...value, ...changed });
  });
  const { attempt, problem } = useAttempt();
  if (!loading && !user) return <Notice title="Sign in to see your settings."><a className="ot-btn ot-btn--pop" href={signInLink("/settings")}>Sign in</a></Notice>;
  if (!user || !choices) return <main aria-busy />;
  return (
    <main className="ot-wrap ot-plain">
      <h1>Settings</h1>
      <section className="ot-who" aria-label="Your account">
        <span className="ot-avatar is-large" aria-hidden>{initialOf(user)}</span>
        <p><b className="ot-head">{nameOf(user) || "Signed in"}</b><br /><span className="ot-soft">{user.email}</span></p>
      </section>
      <section className="ot-defaults" aria-labelledby="defaults">
        <div>
          <h2 id="defaults" className="ot-head">New reels start with</h2>
          <p className="ot-soft">You can still change both for any reel.</p>
          {problem && <Alert>{problem}</Alert>}
        </div>
        <StylePicker chosen={choices.style} onChoose={(style) => attempt(() => save({ style }))} />
        <NarratorPicker chosen={choices.narrator} onChoose={(narrator) => attempt(() => save({ narrator }))} />
      </section>
      {children}
    </main>
  );
};

"use client";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { initialOf, nameOf } from "@/lib/account";
import { signInLink } from "@/lib/sign-in";
import { Bone } from "./Bone";
import { DeleteEverything } from "./DeleteEverything";
import { Notice } from "./Notice";

export const Settings = () => {
  const { user, loading } = useAuth();
  if (!loading && !user) return <Notice title="Sign in to see your settings."><a className="ot-btn ot-btn--pop" href={signInLink("/settings")}>Sign in</a></Notice>;
  return (
    <main className="ot-wrap ot-plain" aria-busy={!user}>
      <h1 tabIndex={-1}>Settings</h1>
      <section className="ot-who" aria-label="Your account">
        <span className="ot-avatar is-large" aria-hidden>{user && initialOf(user)}</span>
        <p><b className="ot-head">{user ? nameOf(user) || "Signed in" : <Bone width="8em" />}</b><br /><span className="ot-soft">{user?.email ?? <Bone width="13em" />}</span></p>
      </section>
      {user && <DeleteEverything />}
    </main>
  );
};

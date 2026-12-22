"use client";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRecentReels } from "@/lib/my-reels";
import { PRODUCT } from "@/lib/product";
import { signInLink } from "@/lib/sign-in";
import { isBeingMade, stageNote } from "@/lib/stages";
import { AccountMenu } from "./AccountMenu";

export const TopBar = () => {
  const path = usePathname();
  const { user, loading, signOut } = useAuth();
  const reels = useRecentReels();
  const live = reels?.find(isBeingMade);
  return (
    <header className="ot-wrap ot-top">
      <Link href="/" className="ot-mark" aria-label={`${PRODUCT.name}, home`}>{PRODUCT.name}</Link>
      <div className="ot-top__right">
        {path === "/" && live && <Link href={`/reels/${live.id}`} className="ot-live">{stageNote(live)}</Link>}
        {user && <AccountMenu user={user} path={path} onSignOut={() => signOut()} />}
        {!user && !loading && (
          <>
            {path !== "/" && path !== "/reels" && Boolean(reels?.length) && <Link href="/reels" className="ot-link">Your reels</Link>}
            {/* A plain link, because signing in leaves the site and Next.js would otherwise prefetch it. */}
            <a className="ot-link" href={signInLink(path)}>Sign in</a>
          </>
        )}
      </div>
    </header>
  );
};

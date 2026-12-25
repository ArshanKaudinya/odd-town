"use client";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRecentReels, type ReelSummary } from "@/lib/my-reels";
import { PRODUCT } from "@/lib/product";
import { useFramesDone } from "@/lib/progress";
import { signInLink } from "@/lib/sign-in";
import { isBeingMade, shortStageNote } from "@/lib/stages";
import { AccountMenu } from "./AccountMenu";
import { Optional } from "./Optional";
import { TownPill } from "./town/TownPill";

const LiveReel = ({ reel }: { reel: ReelSummary }) => <Link href={`/reels/${reel.id}`} className="ot-live">{shortStageNote({ ...reel, framesDone: useFramesDone(reel) })}</Link>;

/** The way to the reel being made, or for someone without an account menu, to all of them. */
const ReelsShortcut = ({ path, hasMenu }: { path: string; hasMenu: boolean }) => {
  const reels = useRecentReels();
  const live = reels?.find(isBeingMade);
  if (path === "/") return live && <LiveReel reel={live} />;
  return !hasMenu && path !== "/reels" && Boolean(reels?.length) && <Link href="/reels" className="ot-link">Your reels</Link>;
};

export const TopBar = () => {
  const path = usePathname();
  const { user, loading, signOut } = useAuth();
  if (path === "/live") return null;
  return (
    <header className="ot-wrap ot-top">
      <Link href="/" className="ot-mark" aria-label={`${PRODUCT.name}, home`}>{PRODUCT.name}</Link>
      <div className="ot-top__right">
        <Optional><ReelsShortcut path={path} hasMenu={loading || Boolean(user)} /></Optional>
        {path === "/" && <TownPill />}
        {user && <AccountMenu user={user} path={path} onSignOut={() => signOut()} />}
        {/* A plain link, because signing in leaves the site and Next.js would otherwise prefetch it. */}
        {!user && !loading && <a className="ot-link" href={signInLink(path)}>Sign in</a>}
      </div>
    </header>
  );
};

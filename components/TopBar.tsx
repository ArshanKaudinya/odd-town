"use client";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRODUCT } from "@/lib/product";
import { signInLink } from "@/lib/sign-in";
import { AccountMenu } from "./AccountMenu";

/** On every page but the town, which fills the window and has its own. */
export const TopBar = () => {
  const path = usePathname();
  const { user, loading, signOut } = useAuth();
  if (path === "/") return null;
  return (
    <header className="ot-wrap ot-top">
      <Link href="/" className="ot-mark" aria-label={`${PRODUCT.name}, back to the town`}>{PRODUCT.name}</Link>
      <div className="ot-top__right">
        <Link href="/" className="ot-link">Back to the town</Link>
        {user && <AccountMenu user={user} path={path} onSignOut={() => signOut()} />}
        {/* A plain link, because signing in leaves the site and Next.js would otherwise prefetch it. */}
        {!user && !loading && <a className="ot-link" href={signInLink(path)}>Sign in</a>}
      </div>
    </header>
  );
};

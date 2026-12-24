"use client";
import type { User } from "@workos-inc/node";
import Link from "next/link";
import { initialOf } from "@/lib/account";
import { useMenu } from "@/lib/use-menu";

const PAGES = [
  { href: "/settings", name: "Settings" },
  { href: "/reels", name: "Your reels" },
  { href: "/contact", name: "Contact" },
];

export const AccountMenu = ({ user, path, onSignOut }: { user: User; path: string; onSignOut: () => void }) => {
  const { open, setOpen, menu, button } = useMenu();
  return (
    <div className="ot-account" ref={menu}>
      <button type="button" ref={button} className="ot-account__button" aria-label="Your account" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
        <span className="ot-avatar">{initialOf(user)}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3.5 6l4.5 4.5L12.5 6" /></svg>
      </button>
      <ul id="account-menu" className="ot-menu" hidden={!open}>
        {PAGES.map(({ href, name }) => <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>{name}</Link></li>)}
        <li><button type="button" onClick={onSignOut}>Sign out</button></li>
      </ul>
    </div>
  );
};

"use client";
import type { User } from "@workos-inc/node";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { initialOf } from "@/lib/account";

const PAGES = [
  { href: "/settings", name: "Settings" },
  { href: "/reels", name: "Your reels" },
  { href: "/contact", name: "Contact" },
];

export const AccountMenu = ({ user, path, onSignOut }: { user: User; path: string; onSignOut: () => void }) => {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = ({ target }: Event) => { if (!menu.current!.contains(target as Node)) setOpen(false); };
    const closeOnEscape = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      setOpen(false);
      button.current!.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  return (
    <div className="ot-account" ref={menu}>
      <button type="button" ref={button} className="ot-account__button" aria-label="Your account" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
        <span className="ot-avatar">{initialOf(user)}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3.5 6l4.5 4.5L12.5 6" /></svg>
      </button>
      <ul id="account-menu" className="ot-account__menu" hidden={!open}>
        {PAGES.map(({ href, name }) => <li key={href}><Link href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>{name}</Link></li>)}
        <li><button type="button" onClick={onSignOut}>Sign out</button></li>
      </ul>
    </div>
  );
};

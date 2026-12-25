import { useEffect, useState, useSyncExternalStore } from "react";
import { tabStorage } from "@/lib/storage";
import type { LiveTown } from "@/town/live/engine";

/** In the address of the site, and in this tab for as long as it takes to make a character or to sign in. */
const WITH = "with";
const INVITED_BY = "town-invited-by";
const IDS = /^[a-z0-9-]{1,24}$/;
/** What to send to a friend, who then starts right beside this one. */
export const invitationFrom = (id?: string) => { const address = new URL("/", location.href); if (id) address.searchParams.set(WITH, id); return address.href; };

const never = () => () => {};
const inviter = () => {
  const given = new URL(location.href).searchParams.get(WITH);
  return given !== null && IDS.test(given) ? given : (tabStorage.read(INVITED_BY) ?? undefined);
};
/** Whoever comes by a friend's link starts beside them, once. `own` is their character, as soon as it is on its feet and this page knows where everybody is. */
export const useInvitation = (town: LiveTown | null, own: string | undefined) => {
  const by = useSyncExternalStore(never, inviter, () => undefined);
  /** Whom they stand beside now, or before whose house. */
  const [beside, setBeside] = useState<{ readonly id: string; readonly isOut: boolean }>();
  useEffect(() => {
    const [address, given] = [new URL(location.href), inviter()];
    if (!address.searchParams.has(WITH)) return;
    if (given) tabStorage.write(INVITED_BY, given);
    address.searchParams.delete(WITH);
    history.replaceState(history.state, "", address);
  }, []);
  useEffect(() => {
    if (!town || !own || !by) return;
    const timer = setTimeout(() => {
      if (tabStorage.read(INVITED_BY) === null) return;
      tabStorage.remove(INVITED_BY);
      if (by !== own && town.startBeside(by)) setBeside({ id: by, isOut: town.isOut(by) });
    }, 0);
    return () => clearTimeout(timer);
  }, [town, own, by]);
  return { by, beside, forget: () => setBeside(undefined) };
};

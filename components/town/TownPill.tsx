"use client";
import Image from "next/image";
import Link from "next/link";
import { useTownClock } from "./use-town-clock";

export const TownPill = () => {
  const clock = useTownClock();
  return <Link className="ot-pill" href="/live"><Image src="/town/dot.webp" alt="" width={36} height={36} unoptimized /><span>Live town{clock && <span className="ot-pill__clock">, {clock}</span>}</span></Link>;
};

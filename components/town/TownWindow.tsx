"use client";
import Image from "next/image";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useQueryOr } from "@/lib/use-query-or";
import { capital } from "./wording";

const NEWEST = { paginationOpts: { numItems: 1, cursor: null } };
const ALWAYS_TRUE = "It never stops, and anybody can make something happen.";

/** The way in to the live town from the home page, with the last thing that is in its log. */
export const TownWindow = () => {
  const last = useQueryOr(api.town.log.all, NEWEST, undefined)?.page[0];
  return (
    <section className="ot-wrap ot-townwrap">
      <Link className="ot-town" href="/live">
        <Image src="/town/passports.jpg" alt="Dot selling passports outside the bakery" width={1440} height={900} sizes="(max-width: 1312px) 100vw, 1312px" />
        <span className="ot-town__say"><span><b>Meanwhile, in the live town</b><span>{last ? `${capital(last.told).replace(/[.]$/, "")}.` : ALWAYS_TRUE}</span></span><span>Go and look</span></span>
      </Link>
    </section>
  );
};

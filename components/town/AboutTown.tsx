import Link from "next/link";
import { PRODUCT } from "@/lib/product";
import { DEEDS } from "@/town/src/deeds";

/** What the town is, for whoever cannot see it: the picture says nothing to a screen reader or a search engine. */
export const AboutTown = () => (
  <section className="lv-about" aria-labelledby="lv-about">
    <h2 id="lv-about">{PRODUCT.kind}</h2>
    <p>{PRODUCT.name} is one 3D cartoon town that everybody plays in at the same time, on a phone or a computer. Make a character, move into a house, and walk about with friends and strangers. It is free, and there is nothing to download and no account to make.</p>
    <p>Get all twelve neighbours to sign for you, and you are the statue on the square. On the way, throw a pie at the mayor, go fishing, propose to a baker, race to the flag, look for golden socks, or vote on a story that goes on every hour.</p>
    <nav aria-label="More pages">
      <Link className="ot-link" href="/things-to-do" prefetch={false}>All {DEEDS.length} things to do</Link>
      <Link className="ot-link" href="/things-to-do#first-steps" prefetch={false}>How to play</Link>
      <Link className="ot-link" href="/contact" prefetch={false}>Contact</Link>
    </nav>
  </section>
);

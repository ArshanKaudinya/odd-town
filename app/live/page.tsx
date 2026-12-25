import type { Metadata } from "next";
import { Lilita_One } from "next/font/google";
import { preload } from "react-dom";
import { LiveTown } from "@/components/town/LiveTown";
import "./live.css";

export const metadata: Metadata = { title: "The live town", description: "A cartoon town that never stops. Make one character, move in, and everybody watching sees what you get up to." };

/** The same lettering as in app/fonts.ts. Asked for here, it comes ahead of the page, because the posters start with it. */
const lettering = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-town" });
const FIRST_POSTER = ["/live/plum-back.avif", "/live/plum-hero.avif"];

const LivePage = () => {
  for (const picture of FIRST_POSTER) preload(picture, { as: "image", type: "image/avif", fetchPriority: "high" });
  return <div className={lettering.variable}><LiveTown /></div>;
};
export default LivePage;

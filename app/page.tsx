import { Lilita_One } from "next/font/google";
import { preload } from "react-dom";
import { LiveTown } from "@/components/town/LiveTown";
import "@/components/town/town.css";

/** The same lettering as in fonts.ts. Asked for here, it comes ahead of the page, because the posters start with it. */
const lettering = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-town" });
const FIRST_POSTER = ["/posters/plum-back.avif", "/posters/plum-hero.avif"];

const TownPage = () => {
  for (const picture of FIRST_POSTER) preload(picture, { as: "image", type: "image/avif", fetchPriority: "high" });
  return <div className={lettering.variable}><LiveTown /></div>;
};
export default TownPage;

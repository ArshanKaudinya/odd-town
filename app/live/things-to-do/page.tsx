import type { Metadata } from "next";
import NextImage from "next/image";
import Link from "next/link";
import { DeedPicture } from "@/components/town/deed-pictures";
import { CoinIcon } from "@/components/town/icons";
import { coinsText } from "@/components/town/wording";
import { DEEDS, GROUPS, type Deed, type Group } from "@/town/src/deeds";
import "./things-to-do.css";

export const metadata: Metadata = {
  title: "Things to do in the live town",
  description: `${DEEDS.length} things your character can do in a cartoon town that never stops. Throw hands, propose, go to the bank, or hold a letter for good.`,
  alternates: { canonical: "/live/things-to-do" },
};

const ABOUT: Readonly<Record<Group, string>> = {
  moves: "Anywhere, any time. Most of them can also be kept up for good, which nobody will ask you to do.",
  people: "Pick whoever is nearest, or press somebody. They may well have opinions.",
  places: "Your character knows the way. Money is pretend, and the bank has more of it.",
  hands: "Whatever you pick stays in hand, day and night, until you say to put it down.",
};
/** Said the way somebody would type it. */
const SAID = ["Throw hands with Kevin", "Always hold a letter", "Propose to Nell", "Ride a giant snail to the bank"];

const Row = ({ deed }: { deed: Deed }) => (
  <li id={deed.id}><DeedPicture deed={deed} /><div><h3>{deed.label}</h3><p>{deed.about}</p>{deed.price !== undefined && <p className="td-price"><CoinIcon />{coinsText(deed.price)}</p>}</div></li>
);

const ThingsToDoPage = () => (
  <main className="td">
    <header className="td-top"><div className="ot-wrap">
      <div>
        <h1>{DEEDS.length} things to do in town, and counting</h1>
        <p>Your character lives here day and night, and does what you say. In the town you press one of these, or type it in your own words.</p>
        <ul className="td-said" aria-label="For example">{SAID.map((one) => <li key={one}>{one}</li>)}</ul>
        <Link href="/live" className="td-go">Step into the town</Link>
      </div>
      <NextImage src="/live/kevin-hero.avif" width={900} height={1125} alt="" unoptimized priority />
    </div></header>
    <nav className="ot-wrap td-jump" aria-label="Kinds of things to do">{(Object.keys(GROUPS) as Group[]).map((group) => <a key={group} href={`#${group}`}>{GROUPS[group]}</a>)}</nav>
    {(Object.keys(GROUPS) as Group[]).map((group) => (
      <section key={group} id={group} className="ot-wrap td-group"><h2>{GROUPS[group]}</h2><p>{ABOUT[group]}</p><ul>{DEEDS.filter((deed) => deed.group === group).map((deed) => <Row key={deed.id} deed={deed} />)}</ul></section>
    ))}
    <section className="ot-wrap td-end"><h2>None of these?</h2><p>Type it anyway. The town works most things out in about ten seconds, and has rarely said no to a snail.</p><Link href="/live" className="td-go">Step into the town</Link></section>
  </main>
);
export default ThingsToDoPage;

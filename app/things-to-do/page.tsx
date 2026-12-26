import type { Metadata } from "next";
import NextImage from "next/image";
import Link from "next/link";
import { DeedPicture } from "@/components/town/deed-pictures";
import { CoinIcon } from "@/components/town/icons";
import { coinsText } from "@/components/town/wording";
import { PRODUCT } from "@/lib/product";
import { ARTICLES, labelOf, TOPICS, type Article, type Topic } from "@/lib/town-guide";
import { DEEDS, GROUPS, type Deed, type Group } from "@/town/src/deeds";
import "./things-to-do.css";

export const metadata: Metadata = {
  title: { absolute: `${DEEDS.length} things to do in ${PRODUCT.name}, and how to play` },
  description: `Everything your character can do in ${PRODUCT.name}, a free online town game, and answers to ${ARTICLES.length} questions: how to walk, earn coins, find secrets or get married.`,
};

const ABOUT: Readonly<Record<Group, string>> = {
  moves: "Anywhere, any time. Most of them can also be kept up for good, which nobody will ask you to do.",
  people: "Pick whoever is nearest, or press somebody. They may well have opinions.",
  places: "Your character knows the way. Money is pretend, and the bank has more of it.",
  hands: "Whatever you pick stays in hand, day and night, until you put it down.",
};
const EXAMPLES = ["Throw hands with Kevin", "Go fishing", "Propose to Nell", "Hold a letter for good"];

const Row = ({ deed }: { deed: Deed }) => (
  <li id={deed.id}><DeedPicture deed={deed} /><div><h3>{deed.label}</h3><p>{deed.about}</p>{deed.price !== undefined && <p className="td-price"><CoinIcon />{coinsText(deed.price)}</p>}</div></li>
);
/** Not a deed or a kind of deed, so that every part of the page has an address of its own. */
const topicId = (topic: Topic) => `about-${topic}`;
/** Marked up for search engines where it stands, so that they read what people read. */
const Question = ({ article: { id, question, answer, presses } }: { article: Article }) => {
  const more = presses.filter((one) => one.kind === "read" || one.kind === "deed");
  return (
    <li id={id} itemProp="mainEntity" itemScope itemType="https://schema.org/Question">
      <h3 itemProp="name">{question}</h3>
      <div itemProp="acceptedAnswer" itemScope itemType="https://schema.org/Answer"><p itemProp="text">{answer}</p></div>
      {more.length > 0 && <p className="td-more">{more.map((one) => <a key={one.id} href={`#${one.id}`}>{labelOf(one, true)}</a>)}</p>}
    </li>
  );
};

const ThingsToDoPage = () => (
  <main className="td">
    <header className="td-top"><div className="ot-wrap">
      <div>
        <h1>{DEEDS.length} things to do in {PRODUCT.name}, and counting</h1>
        <p>Your character lives here day and night, and does what you ask. Press one of these in the town and off they go. If you wonder how something works, the answers are further down.</p>
        <ul className="td-said" aria-label="For example">{EXAMPLES.map((one) => <li key={one}>{one}</li>)}</ul>
        <Link href="/" className="td-go">Step into the town</Link>
      </div>
      <NextImage src="/posters/kevin-hero.avif" width={900} height={1125} alt="Kevin, the town’s accountant: a robot in a shirt and a red tie, holding a mug" unoptimized priority />
    </div></header>
    <nav className="ot-wrap td-jumps" aria-label="On this page">
      <div className="td-jump"><b>Things to do</b>{(Object.keys(GROUPS) as Group[]).map((group) => <a key={group} href={`#${group}`}>{GROUPS[group]}</a>)}</div>
      <div className="td-jump"><b>Questions</b>{(Object.keys(TOPICS) as Topic[]).map((topic) => <a key={topic} href={`#${topicId(topic)}`}>{TOPICS[topic]}</a>)}</div>
    </nav>
    {(Object.keys(GROUPS) as Group[]).map((group) => (
      <section key={group} id={group} className="ot-wrap td-group"><h2>{GROUPS[group]}</h2><p>{ABOUT[group]}</p><ul>{DEEDS.filter((deed) => deed.group === group).map((deed) => <Row key={deed.id} deed={deed} />)}</ul></section>
    ))}
    <div className="td-questions" itemScope itemType="https://schema.org/FAQPage">
      <header className="ot-wrap"><h2>How it all works</h2><p>{ARTICLES.length} answers. In the town, the same ones are behind the magnifying glass at the top. If yours is missing, <Link href="/contact">write to us</Link>.</p></header>
      {(Object.keys(TOPICS) as Topic[]).map((topic) => (
        <section key={topic} id={topicId(topic)} className="ot-wrap td-topic"><h2>{TOPICS[topic]}</h2><ul>{ARTICLES.filter((one) => one.topic === topic).map((article) => <Question key={article.id} article={article} />)}</ul></section>
      ))}
    </div>
    <section className="ot-wrap td-end"><h2>Enough reading</h2><p>Somebody is about to walk past the bakery with a pie.</p><Link href="/" className="td-go">Step into the town</Link></section>
  </main>
);
export default ThingsToDoPage;

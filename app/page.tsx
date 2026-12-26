import { Lilita_One } from "next/font/google";
import { preload } from "react-dom";
import { AboutTown } from "@/components/town/AboutTown";
import { LiveTown } from "@/components/town/LiveTown";
import { PRODUCT } from "@/lib/product";
import "@/components/town/town.css";

/** The same lettering as in fonts.ts. Asked for here, it comes ahead of the page, because the posters start with it. */
const lettering = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-town" });
const FIRST_POSTER = ["/posters/plum-back.avif", "/posters/plum-hero.avif"];

const HOME = `${PRODUCT.address}/`;
/** Tells search engines the name of the site, and that it is a game. Google does not take "VideoGame" on its own for an app. */
const FACTS = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${HOME}#site`, url: HOME, name: PRODUCT.name, alternateName: new URL(HOME).host, inLanguage: "en" },
    {
      "@type": ["VideoGame", "WebApplication"], "@id": `${HOME}#game`, url: HOME, name: PRODUCT.name, description: PRODUCT.description, image: `${HOME}opengraph-image.jpg`, inLanguage: "en", isPartOf: { "@id": `${HOME}#site` },
      applicationCategory: "GameApplication", operatingSystem: "Any", browserRequirements: "Requires JavaScript and WebGL", gamePlatform: "Web browser", genre: ["Life simulation", "Sandbox"], playMode: "https://schema.org/MultiPlayer",
      isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    },
  ],
};

const TownPage = () => {
  for (const picture of FIRST_POSTER) preload(picture, { as: "image", type: "image/avif", fetchPriority: "high" });
  return (
    <div className={lettering.variable}>
      <LiveTown />
      <AboutTown />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FACTS) }} />
    </div>
  );
};
export default TownPage;

import type { Metadata } from "next";
import { ReelView } from "@/components/reel/ReelView";
import { finishedCard } from "@/lib/finished-card";
import { PRODUCT } from "@/lib/product";
import { reelCard } from "@/lib/reel-card";
import { STYLE_CARDS } from "@/lib/styles";

interface Props { readonly params: Promise<{ id: string }> }

const UNLISTED = { robots: { index: false } } satisfies Metadata;

/** Only a finished reel says what it is. Every other link looks like a link to the site. */
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { id } = await params;
  const card = await reelCard(id);
  const finished = card && finishedCard(card);
  if (!card) return { ...UNLISTED, title: "Reel", openGraph: { siteName: PRODUCT.name, title: `${PRODUCT.name}: ${PRODUCT.promise}` } };
  if (!finished) return { ...UNLISTED, title: card.title };
  const { title, seconds, style, video } = finished;
  const description = `A ${Math.round(seconds)}-second cartoon reel in ${STYLE_CARDS[style].name}, made with ${PRODUCT.name}.`;
  return {
    ...UNLISTED, title, description,
    openGraph: { type: "video.other", siteName: PRODUCT.name, title, description, url: `/reels/${id}`, videos: [{ url: video, type: "video/mp4", width: 1080, height: 1920 }] },
  };
};

const ReelPage = async ({ params }: Props) => {
  const { id } = await params;
  return <ReelView address={id} card={await reelCard(id)} />;
};
export default ReelPage;

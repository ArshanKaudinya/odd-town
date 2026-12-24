import { drawReelCard, drawSiteCard, SHARE_CARD } from "@/app/_share/ShareCard";
import { finishedCard } from "@/lib/finished-card";
import { PRODUCT } from "@/lib/product";
import { reelCard } from "@/lib/reel-card";
import { STYLE_CARDS } from "@/lib/styles";

export const alt = `A cartoon reel made with ${PRODUCT.name}`;
export const { size, contentType } = SHARE_CARD;

const COVER_PATIENCE_MS = 3000;
const fetchCover = async (address: string) => {
  const response = await fetch(address, { signal: AbortSignal.timeout(COVER_PATIENCE_MS) });
  if (!response.ok) throw new Error(`the cover answered ${response.status}`);
  return response.bytes();
};

/** Shows the reel once there is something to show. Anything that goes wrong leaves the picture of the site. */
const ReelImage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const card = await reelCard((await params).id);
  const finished = card && finishedCard(card);
  if (!finished?.cover) return drawSiteCard();
  const { title, style, seconds, cover } = finished;
  try {
    return await drawReelCard(title, `${Math.round(seconds)} seconds, ${STYLE_CARDS[style].name}`, await fetchCover(cover));
  } catch (error) {
    console.error("could not draw the picture of a reel:", error);
    return drawSiteCard();
  }
};
export default ReelImage;

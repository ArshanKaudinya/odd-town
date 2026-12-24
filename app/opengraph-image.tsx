import { PRODUCT } from "@/lib/product";
import { drawSiteCard, SHARE_CARD } from "./_share/ShareCard";

export const alt = `${PRODUCT.name}: ${PRODUCT.promise}`;
export const { size, contentType } = SHARE_CARD;

export default drawSiteCard;

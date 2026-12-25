import type { Take } from "@/town/live/engine";

const [WIDE, HIGH] = [1080, 1350];
const PICTURE = { left: 48, top: 48, width: 984, height: 1064 } as const;
/** How many times as high as the person the photo is, how much of the picture it takes at the least, and how much of the free room is over their head. */
const [ROOM, LEAST, OVERHEAD] = [1.6, 0.25, 0.55];
const [PAPER, INK, SOFT, RIM] = ["#fff6e6", "#2b1628", "#6d5a68", "#1d1b18"] as const;
/** Never past the edge of what there is. */
const between = (value: number, most: number) => Math.min(Math.max(0, most), Math.max(0, value));

export interface Signed { readonly name: string; readonly when: string; readonly where: string }
/** A framed photo of one's own character, ready to be saved or sent. It is made on this device and goes nowhere by itself. */
export const photoCard = ({ name, when, where }: Signed, onReady: (photo: Blob | null) => void): Take => (picture, { x, head, feet }) => {
  const card = document.createElement("canvas");
  [card.width, card.height] = [WIDE, HIGH];
  const pen = card.getContext("2d");
  if (!pen) return onReady(null);
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, WIDE, HIGH);
  const shape = PICTURE.width / PICTURE.height;
  const tall = (feet - head) * picture.height;
  const height = Math.min(Math.max(tall * ROOM, picture.height * LEAST), picture.height, picture.width / shape);
  const width = height * shape;
  const [left, top] = [between(x * picture.width - width / 2, picture.width - width), between(head * picture.height - (height - tall) * OVERHEAD, picture.height - height)];
  pen.drawImage(picture, left, top, width, height, PICTURE.left, PICTURE.top, PICTURE.width, PICTURE.height);
  pen.lineWidth = 6;
  pen.strokeStyle = RIM;
  pen.strokeRect(PICTURE.left, PICTURE.top, PICTURE.width, PICTURE.height);
  const lettering = getComputedStyle(document.querySelector(".lv") ?? document.body).getPropertyValue("--font-town") || "sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  pen.fillStyle = INK;
  pen.font = `76px ${lettering}`;
  pen.fillText(name, WIDE / 2, 1222, PICTURE.width);
  pen.fillStyle = SOFT;
  pen.font = `34px ${lettering}`;
  pen.fillText(`${when} · ${where}`, WIDE / 2, 1288, PICTURE.width);
  card.toBlob(onReady, "image/jpeg", 0.92);
};

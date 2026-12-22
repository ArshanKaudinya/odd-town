import Link from "next/link";
import type { ReelSummary } from "@/lib/my-reels";
import { stageNote } from "@/lib/stages";
import { ReelFrame } from "./ReelFrame";

export const ReelShelf = ({ reels }: { reels: readonly ReelSummary[] }) => (
  <ul className="ot-shelf">
    {reels.map((reel) => (
      <li key={reel.id}>
        <Link href={`/reels/${reel.id}`}>
          <ReelFrame>
            {/* eslint-disable-next-line @next/next/no-img-element -- a signed link that changes, already the right size */}
            {reel.cover ? <img src={reel.cover} alt="" /> : <span className="ot-blank">No frames yet</span>}
          </ReelFrame>
          <b>{reel.title}</b>
          <span className="ot-small ot-soft">{stageNote(reel)}</span>
        </Link>
      </li>
    ))}
  </ul>
);

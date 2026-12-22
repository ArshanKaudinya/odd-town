import type { ReactNode } from "react";

/** The upright 9:16 picture every reel, example and cover is shown in. */
export const ReelFrame = ({ dim = false, children }: { dim?: boolean; children: ReactNode }) => (
  <span className={dim ? "ot-reel is-dim" : "ot-reel"}><span className="ot-reel__in">{children}</span></span>
);

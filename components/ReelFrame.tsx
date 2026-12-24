import type { ReactNode } from "react";

/** The upright 9:16 picture every reel, example and cover is shown in. */
export const ReelFrame = ({ children }: { children?: ReactNode }) => (
  <span className="ot-reel"><span className="ot-reel__in">{children}</span></span>
);

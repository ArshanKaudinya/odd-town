import type { ReactNode } from "react";
import { STYLES } from "../render/src/style-names.ts";
import { ReelFrame } from "./ReelFrame";
import { StyleStill } from "./StyleExample";

/** A page with one thing to say and one thing to do next. */
export const Notice = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="ot-wrap ot-lost">
    <div><ReelFrame><StyleStill style={STYLES[0]} /></ReelFrame></div>
    <div>
      <h1 tabIndex={-1}>{title}</h1>
      {children}
    </div>
  </main>
);

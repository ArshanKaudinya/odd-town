import type { ReactNode } from "react";
import { Alert } from "../Alert";

interface Parts {
  readonly screen: ReactNode;
  readonly title: string;
  readonly status: string;
  readonly alert?: string;
  readonly children?: ReactNode;
  /** On a phone, a tight page keeps the picture small beside the title. */
  readonly shape?: "editor" | "tight" | "wide" | "player";
}
const PAGE = { editor: " is-tight", tight: " is-tight", wide: "", player: "" };
const SCREEN = { editor: "", tight: "", wide: " is-big", player: " is-big" };
const SIDE = { editor: " is-ready", tight: "", wide: " is-wide", player: "" };

/** The picture on the left, everything about the reel on the right. */
export const ReelLayout = ({ screen, title, status, alert, children, shape }: Parts) => (
  <main className={`ot-wrap ot-page${shape ? PAGE[shape] : ""}`}>
    <div className={`ot-screen${shape ? SCREEN[shape] : ""}`}>{screen}</div>
    <div className={`ot-side${shape ? SIDE[shape] : ""}`}>
      <div className="ot-titles">
        <h1>{title}</h1>
        <p className="ot-soft" role="status">{status}</p>
        {alert && <Alert>{alert}</Alert>}
      </div>
      {children}
    </div>
  </main>
);

/** What can be done next, always at the bottom of the window. */
export const ActionBar = ({ hint, links, children }: { hint?: string; links?: ReactNode; children?: ReactNode }) => (
  <div className="ot-acts">
    <div className="ot-wrap">
      <p className="ot-soft">{hint}</p>
      {links && <div className="ot-acts__row">{links}</div>}
      {children}
    </div>
  </div>
);

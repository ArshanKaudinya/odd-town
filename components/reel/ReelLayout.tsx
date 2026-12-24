import type { ReactNode } from "react";
import { Alert } from "../Alert";

/** On a phone, a tight page keeps the picture small beside the title. */
export type Shape = "editor" | "tight" | "wide" | "player";
interface Parts {
  readonly screen: ReactNode;
  readonly title: ReactNode;
  readonly status: ReactNode;
  readonly alert?: string;
  readonly children?: ReactNode;
  readonly shape?: Shape;
  /** The reel itself has not arrived yet. */
  readonly loading?: boolean;
}
const PAGE = { editor: " is-tight", tight: " is-tight", wide: "", player: "" };
const SCREEN = { editor: "", tight: "", wide: " is-big", player: " is-big" };
const SIDE = { editor: " is-ready", tight: "", wide: " is-wide", player: "" };

/** The picture on the left, everything about the reel on the right. */
export const ReelLayout = ({ screen, title, status, alert, children, shape, loading }: Parts) => (
  <main className={`ot-wrap ot-page${shape ? PAGE[shape] : ""}`} aria-busy={loading}>
    <div className={`ot-screen${shape ? SCREEN[shape] : ""}`}>{screen}</div>
    <div className={`ot-side${shape ? SIDE[shape] : ""}`}>
      <div className="ot-titles">
        <h1 tabIndex={-1}>{title}</h1>
        <p className="ot-soft">{status}</p>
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

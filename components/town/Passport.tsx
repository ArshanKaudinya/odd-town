import type { RefObject } from "react";
import { signInLink } from "@/lib/sign-in";
import { shortName } from "@/town/src/residents";
import type { Draft } from "./making";
import { LookPicture } from "./pictures";
import { article, capital, plainName } from "./wording";

/** Said wherever somebody can move in. */
export const keptBy = (isSignedIn: boolean) => (isSignedIn ? "Moving in is for good, and your account keeps them for you." : "Moving in is for good, and a cookie keeps them on this device.");

/** The last step. It says what stays for good and what does not, and nothing is made before somebody has agreed. */
export const Passport = ({ draft: { name, look, job, want }, place, isSignedIn, isStamped, title }: { draft: Draft; place: string; isSignedIn: boolean; isStamped: boolean; title: RefObject<HTMLHeadingElement | null> }) => (
  <>
    <h2 ref={title} tabIndex={-1} className="lv-big">This is you in this town, for good.</h2>
    <div className="lv-pass">
      <div className="lv-pass__photo"><LookPicture look={look} framing="head" /></div>
      <dl>
        <div><dt>Name</dt><dd className="is-name">{name}</dd></div>
        <div><dt>Is</dt><dd>{capital(article(plainName(look.species).toLowerCase()))}</dd></div>
        <div><dt>Job</dt><dd>{capital(job)}</dd></div>
        <div><dt>Wants</dt><dd>{capital(want)}</dd></div>
        <div><dt>Lives at</dt><dd>{place}</dd></div>
      </dl>
      {isStamped && <span className="lv-stamp" role="status">Moved in</span>}
    </div>
    <ul className="lv-terms">
      <li><b>Stays for ever</b>The name, the job, what they want, and being {article(plainName(look.species).toLowerCase())}.</li>
      <li><b>Changes whenever you like</b>Clothes, colours, hair, size and the whole house.</li>
      <li><b>One each</b>So make sure you like {shortName(name)}.</li>
    </ul>
    {!isSignedIn && <p className="lv-soft">Clear your cookies and this device forgets you. <a href={signInLink("/")}>Sign in</a> and {shortName(name)} is there on your other devices too.</p>}
  </>
);

/** The button is the promise, so what it means stands right over it. */
export const Agreement = ({ isSignedIn, isBusy, problem, onAccept, onBack }: { isSignedIn: boolean; isBusy: boolean; problem?: string; onAccept: () => void; onBack: () => void }) => (
  <>
    <p className="lv-soft">{keptBy(isSignedIn)}</p>
    {problem && <p className="lv-note" role="alert">{problem}</p>}
    <div className="lv-duo"><button type="button" className="lv-btn is-tall" disabled={isBusy} onClick={onBack}>Change something</button><button type="button" className="lv-btn is-pop is-tall" disabled={isBusy} onClick={onAccept}>{isBusy ? "Checking the papers" : "Move in"}</button></div>
  </>
);

"use client";
import { useConvexAuth } from "convex/react";
import { allowanceNote, canMake } from "@/lib/allowance";
import { signInLink } from "@/lib/sign-in";
import { useReelsLeft } from "@/lib/use-reels-left";
import { Optional } from "../Optional";

interface Props {
  readonly reelId: string;
  readonly disabled: boolean;
  /** Whether this try was promised, so that it does not count against the day. */
  readonly isFree: boolean;
  readonly onMake: () => void;
  /** Runs before leaving for the sign-in page. Staying is right if it returns false. */
  readonly onSignIn: () => Promise<boolean>;
}

const SignInButton = ({ reelId, disabled, onSignIn }: Props) => {
  const signIn = async () => { if (await onSignIn()) window.location.assign(signInLink(`/reels/${reelId}`)); };
  return <button type="button" className="ot-btn ot-btn--pop" disabled={disabled} onClick={signIn}>Sign in to make the reel</button>;
};

const Make = ({ disabled, onMake }: Pick<Props, "disabled" | "onMake">) => <button type="button" className="ot-btn ot-btn--pop" aria-describedby="allowance" disabled={disabled} onClick={onMake}>Make the reel</button>;

const MakeWithinAllowance = ({ disabled, isFree, onMake }: Props) => {
  const { reelsLeft, now } = useReelsLeft();
  return (
    <>
      <p id="allowance" className="ot-small ot-soft ot-left">{reelsLeft && allowanceNote(reelsLeft, { isFree, now })}</p>
      <Make disabled={disabled || Boolean(reelsLeft && !canMake(reelsLeft, isFree))} onMake={onMake} />
    </>
  );
};

/** Making a reel needs an account, so a visitor is sent to sign in and comes back to this same script. Without a word on the allowance it can still be made. */
export const MakeButton = (props: Props) => {
  const { isAuthenticated } = useConvexAuth();
  return isAuthenticated ? <Optional instead={<Make {...props} />}><MakeWithinAllowance {...props} /></Optional> : <SignInButton {...props} />;
};

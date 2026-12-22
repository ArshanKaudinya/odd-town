"use client";
import { useConvexAuth } from "convex/react";
import { signInLink } from "@/lib/sign-in";

interface Props {
  readonly reelId: string;
  readonly disabled: boolean;
  readonly onMake: () => void;
  /** Runs before leaving for the sign-in page. Staying is right if it returns false. */
  readonly onSignIn: () => Promise<boolean>;
}

/** Making a reel needs an account, so a visitor is sent to sign in and comes back to this same script. */
export const MakeButton = ({ reelId, disabled, onMake, onSignIn }: Props) => {
  const { isAuthenticated } = useConvexAuth();
  const signIn = async () => { if (await onSignIn()) window.location.assign(signInLink(`/reels/${reelId}`)); };
  return (
    <button type="button" className="ot-btn ot-btn--pop" disabled={disabled} onClick={isAuthenticated ? onMake : signIn}>
      {isAuthenticated ? "Make the reel" : "Sign in to make the reel"}
    </button>
  );
};

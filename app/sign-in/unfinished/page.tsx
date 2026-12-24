import type { Metadata } from "next";
import { Notice } from "@/components/Notice";
import { signInLink } from "@/lib/sign-in";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const UnfinishedSignIn = () => (
  <Notice title="That sign-in didn’t finish.">
    <p>It may have taken longer than 10 minutes. Your scripts are safe, so you can try again.</p>
    <a className="ot-btn ot-btn--pop" href={signInLink("/")}>Sign in again</a>
  </Notice>
);
export default UnfinishedSignIn;

import Link from "next/link";
import { Notice } from "./Notice";

export const Missing = () => (
  <Notice title="No reel at this address. The link may be cut short.">
    <Link href="/" className="ot-btn ot-btn--pop">Make a reel</Link>
  </Notice>
);

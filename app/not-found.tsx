import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "No page at this address", alternates: { canonical: null } };

const NotFound = () => (
  <Notice title="No page at this address.">
    <p>The link may be cut short.</p>
    <Link href="/" className="ot-btn ot-btn--pop">Go to the town</Link>
  </Notice>
);
export default NotFound;

import Link from "next/link";
import { Notice } from "@/components/Notice";

const NotFound = () => (
  <Notice title="No page at this address.">
    <p>The link may be cut short.</p>
    <Link href="/" className="ot-btn ot-btn--pop">Go to the home page</Link>
  </Notice>
);
export default NotFound;

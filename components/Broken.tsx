import { useEffect } from "react";
import { reportFault } from "@/lib/report-fault";
import { Notice } from "./Notice";

/** Shown in place of a page that broke. Plain links, because whatever broke may have taken the site's own navigation with it. */
export const Broken = ({ error, retry }: { error: Error; retry: () => void }) => {
  useEffect(() => { reportFault(error); }, [error]);
  return (
    <Notice title="Something broke on this page.">
      <p>What you’ve saved is safe. Try again, and if it keeps happening, <a href="/contact">tell us</a>.</p>
      <button type="button" className="ot-btn ot-btn--pop" onClick={retry}>Try again</button>
    </Notice>
  );
};

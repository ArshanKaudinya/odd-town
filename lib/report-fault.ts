import { IS_REPORTING } from "./error-reports";

/** The reporter is a tenth as large as the page itself, so it is fetched beside the page instead of with it. */
export const fetchReporter = () => import("./page-reporter");

/** A report that can't be sent has nobody to complain to. */
export const reportFault = (fault: unknown) => { if (IS_REPORTING) fetchReporter().then(({ captureException }) => captureException(fault), () => {}); };

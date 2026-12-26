import { IS_REPORTING } from "./lib/error-reports";
import { fetchReporter, reportFault } from "./lib/report-fault";

/** Reports what goes wrong before the reporter is there. From then on it listens by itself. */
if (IS_REPORTING) {
  const onError = ({ error }: ErrorEvent) => { if (error) reportFault(error); };
  const onRejection = ({ reason }: PromiseRejectionEvent) => reportFault(reason);
  addEventListener("error", onError);
  addEventListener("unhandledrejection", onRejection);
  fetchReporter().then(() => {
    removeEventListener("error", onError);
    removeEventListener("unhandledrejection", onRejection);
  }, () => {});
}

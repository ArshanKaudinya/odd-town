import { captureConsoleIntegration, captureException, init, type ErrorEvent } from "@sentry/browser";
import { atMost, ERROR_REPORTS, FROM_CONSOLE } from "./error-reports";

const REPORTS_A_PAGE = 10;

init({
  ...ERROR_REPORTS,
  // Without the count of visits, which would be one more request for every page.
  integrations: (usual) => [...usual.filter(({ name }) => name !== "BrowserSession"), captureConsoleIntegration(FROM_CONSOLE)],
  beforeSend: atMost<ErrorEvent>(REPORTS_A_PAGE),
});

export { captureException };

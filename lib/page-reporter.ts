import { captureConsoleIntegration, captureException, init, type ErrorEvent } from "@sentry/browser";
import { atMost, ERROR_REPORTS, FROM_CONSOLE } from "./error-reports";

const REPORTS_A_PAGE = 10;
// The count of visits would be one more request for every page, and a time zone says where somebody is.
const LEFT_OUT = ["BrowserSession", "CultureContext"];

init({
  ...ERROR_REPORTS,
  integrations: (usual) => [...usual.filter(({ name }) => !LEFT_OUT.includes(name)), captureConsoleIntegration(FROM_CONSOLE)],
  beforeSend: atMost<ErrorEvent>(REPORTS_A_PAGE),
});

export { captureException };

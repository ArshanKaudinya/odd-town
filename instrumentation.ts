import { captureConsoleIntegration, captureRequestError, init } from "@sentry/nextjs";
import { ERROR_REPORTS, FROM_CONSOLE, IS_REPORTING } from "./lib/error-reports";

export const register = () => { if (IS_REPORTING) init({ ...ERROR_REPORTS, integrations: [captureConsoleIntegration(FROM_CONSOLE)] }); };
export const onRequestError = captureRequestError;

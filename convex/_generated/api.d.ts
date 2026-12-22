/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as allowance from "../allowance.js";
import type * as contact from "../contact.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as narrators from "../narrators.js";
import type * as owners from "../owners.js";
import type * as production from "../production.js";
import type * as reels from "../reels.js";
import type * as settings from "../settings.js";
import type * as validators from "../validators.js";
import type * as videos from "../videos.js";
import type * as voice_assemblyai from "../voice/assemblyai.js";
import type * as voice_deepgram from "../voice/deepgram.js";
import type * as voice_index from "../voice/index.js";
import type * as voice_request from "../voice/request.js";
import type * as writer from "../writer.js";
import type * as writing from "../writing.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  allowance: typeof allowance;
  contact: typeof contact;
  files: typeof files;
  http: typeof http;
  narrators: typeof narrators;
  owners: typeof owners;
  production: typeof production;
  reels: typeof reels;
  settings: typeof settings;
  validators: typeof validators;
  videos: typeof videos;
  "voice/assemblyai": typeof voice_assemblyai;
  "voice/deepgram": typeof voice_deepgram;
  "voice/index": typeof voice_index;
  "voice/request": typeof voice_request;
  writer: typeof writer;
  writing: typeof writing;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  studio: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"studio">;
  r2: import("@convex-dev/r2/_generated/component.js").ComponentApi<"r2">;
};

/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account from "../account.js";
import type * as addresses from "../addresses.js";
import type * as contact from "../contact.js";
import type * as crons from "../crons.js";
import type * as issuers from "../issuers.js";
import type * as owners from "../owners.js";
import type * as pass from "../pass.js";
import type * as spending from "../spending.js";
import type * as town_ask from "../town/ask.js";
import type * as town_chapters from "../town/chapters.js";
import type * as town_characters from "../town/characters.js";
import type * as town_copies from "../town/copies.js";
import type * as town_judge from "../town/judge.js";
import type * as town_limits from "../town/limits.js";
import type * as town_log from "../town/log.js";
import type * as town_looks from "../town/looks.js";
import type * as town_models from "../town/models.js";
import type * as town_own from "../town/own.js";
import type * as town_record from "../town/record.js";
import type * as town_shapes from "../town/shapes.js";
import type * as town_story from "../town/story.js";
import type * as town_viewers from "../town/viewers.js";
import type * as town_walkers from "../town/walkers.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  addresses: typeof addresses;
  contact: typeof contact;
  crons: typeof crons;
  issuers: typeof issuers;
  owners: typeof owners;
  pass: typeof pass;
  spending: typeof spending;
  "town/ask": typeof town_ask;
  "town/chapters": typeof town_chapters;
  "town/characters": typeof town_characters;
  "town/copies": typeof town_copies;
  "town/judge": typeof town_judge;
  "town/limits": typeof town_limits;
  "town/log": typeof town_log;
  "town/looks": typeof town_looks;
  "town/models": typeof town_models;
  "town/own": typeof town_own;
  "town/record": typeof town_record;
  "town/shapes": typeof town_shapes;
  "town/story": typeof town_story;
  "town/viewers": typeof town_viewers;
  "town/walkers": typeof town_walkers;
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
};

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
import type * as allowance from "../allowance.js";
import type * as connector from "../connector.js";
import type * as contact from "../contact.js";
import type * as crons from "../crons.js";
import type * as drawing from "../drawing.js";
import type * as due from "../due.js";
import type * as editing from "../editing.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as issuers from "../issuers.js";
import type * as kept from "../kept.js";
import type * as machines from "../machines.js";
import type * as moving from "../moving.js";
import type * as narrators from "../narrators.js";
import type * as options from "../options.js";
import type * as owners from "../owners.js";
import type * as pacing from "../pacing.js";
import type * as pools from "../pools.js";
import type * as production from "../production.js";
import type * as reels from "../reels.js";
import type * as rehearsing from "../rehearsing.js";
import type * as settings from "../settings.js";
import type * as spending from "../spending.js";
import type * as studio from "../studio.js";
import type * as town_chapters from "../town/chapters.js";
import type * as town_characters from "../town/characters.js";
import type * as town_copies from "../town/copies.js";
import type * as town_judge from "../town/judge.js";
import type * as town_limits from "../town/limits.js";
import type * as town_log from "../town/log.js";
import type * as town_looks from "../town/looks.js";
import type * as town_record from "../town/record.js";
import type * as town_residents from "../town/residents.js";
import type * as town_shapes from "../town/shapes.js";
import type * as town_story from "../town/story.js";
import type * as town_viewers from "../town/viewers.js";
import type * as town_wishes from "../town/wishes.js";
import type * as tries from "../tries.js";
import type * as upkeep from "../upkeep.js";
import type * as validators from "../validators.js";
import type * as videos from "../videos.js";
import type * as voice_assemblyai from "../voice/assemblyai.js";
import type * as voice_deepgram from "../voice/deepgram.js";
import type * as voice_index from "../voice/index.js";
import type * as voice_request from "../voice/request.js";
import type * as voice_unreadable from "../voice/unreadable.js";
import type * as writer_angles from "../writer/angles.js";
import type * as writer_ask from "../writer/ask.js";
import type * as writer_brief from "../writer/brief.js";
import type * as writer_encyclopedia from "../writer/encyclopedia.js";
import type * as writer_index from "../writer/index.js";
import type * as writer_models from "../writer/models.js";
import type * as writer_research from "../writer/research.js";
import type * as writer_review from "../writer/review.js";
import type * as writer_script from "../writer/script.js";
import type * as writer_staging from "../writer/staging.js";
import type * as writer_tones from "../writer/tones.js";
import type * as writing from "../writing.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  addresses: typeof addresses;
  allowance: typeof allowance;
  connector: typeof connector;
  contact: typeof contact;
  crons: typeof crons;
  drawing: typeof drawing;
  due: typeof due;
  editing: typeof editing;
  files: typeof files;
  http: typeof http;
  issuers: typeof issuers;
  kept: typeof kept;
  machines: typeof machines;
  moving: typeof moving;
  narrators: typeof narrators;
  options: typeof options;
  owners: typeof owners;
  pacing: typeof pacing;
  pools: typeof pools;
  production: typeof production;
  reels: typeof reels;
  rehearsing: typeof rehearsing;
  settings: typeof settings;
  spending: typeof spending;
  studio: typeof studio;
  "town/chapters": typeof town_chapters;
  "town/characters": typeof town_characters;
  "town/copies": typeof town_copies;
  "town/judge": typeof town_judge;
  "town/limits": typeof town_limits;
  "town/log": typeof town_log;
  "town/looks": typeof town_looks;
  "town/record": typeof town_record;
  "town/residents": typeof town_residents;
  "town/shapes": typeof town_shapes;
  "town/story": typeof town_story;
  "town/viewers": typeof town_viewers;
  "town/wishes": typeof town_wishes;
  tries: typeof tries;
  upkeep: typeof upkeep;
  validators: typeof validators;
  videos: typeof videos;
  "voice/assemblyai": typeof voice_assemblyai;
  "voice/deepgram": typeof voice_deepgram;
  "voice/index": typeof voice_index;
  "voice/request": typeof voice_request;
  "voice/unreadable": typeof voice_unreadable;
  "writer/angles": typeof writer_angles;
  "writer/ask": typeof writer_ask;
  "writer/brief": typeof writer_brief;
  "writer/encyclopedia": typeof writer_encyclopedia;
  "writer/index": typeof writer_index;
  "writer/models": typeof writer_models;
  "writer/research": typeof writer_research;
  "writer/review": typeof writer_review;
  "writer/script": typeof writer_script;
  "writer/staging": typeof writer_staging;
  "writer/tones": typeof writer_tones;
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
  writers: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"writers">;
  reviewers: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"reviewers">;
  studio: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"studio">;
  r2: import("@convex-dev/r2/_generated/component.js").ComponentApi<"r2">;
};

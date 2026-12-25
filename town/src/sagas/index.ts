import { COLOURS_SAGA } from "./colours.ts";
import { EGG_SAGA } from "./egg.ts";
import { LION_SAGA } from "./lion.ts";
import { MOON_SAGA } from "./moon.ts";
import { NEIGHBOURS_SAGA } from "./neighbours.ts";
import type { Saga } from "./saga.ts";
import { SEA_SAGA } from "./sea.ts";
import { SKY_SAGA } from "./sky.ts";
import { SOCK_SAGA } from "./sock.ts";

export { FINALE } from "./finale.ts";
export { CHAPTERS_IN_A_SAGA, type Saga, type SagaChapter, type SagaChoice } from "./saga.ts";
export const SAGAS: readonly Saga[] = [MOON_SAGA, EGG_SAGA, SKY_SAGA, LION_SAGA, NEIGHBOURS_SAGA, SEA_SAGA, SOCK_SAGA, COLOURS_SAGA];

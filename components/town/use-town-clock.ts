"use client";
import { useSyncExternalStore } from "react";
import { clockFace, townTime } from "@/town/src/clock";

const LOOK_EVERY = 5000;
const everyMoment = (look: () => void) => { const timer = setInterval(look, LOOK_EVERY); return () => clearInterval(timer); };
/** What the clock in town says. Unknown while the page is still being made on the server. */
export const useTownClock = () => useSyncExternalStore(everyMoment, () => clockFace(townTime(Date.now())), () => undefined);

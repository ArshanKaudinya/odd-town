/** Town time is real time. It is counted in seconds since the midnight on which the town opened, by the town's own clock. */
export const MINUTE = 60;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Midnight at the start of 25 December 2026 in India. */
const OPENED_AT = Date.UTC(2026, 11, 24, 18, 30);

export const townTime = (now: number) => (now - OPENED_AT) / 1000;
export const realTime = (time: number) => OPENED_AT + time * 1000;
export const dayOf = (time: number) => Math.floor(time / DAY);
export const hourOf = (time: number) => (time % DAY) / HOUR;
export const clockFace = (time: number) => `${Math.floor(hourOf(time))}:${String(Math.floor((time % HOUR) / MINUTE)).padStart(2, "0")}`;

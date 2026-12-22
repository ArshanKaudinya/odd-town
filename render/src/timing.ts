export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export interface Word { readonly text: string; readonly start: number; readonly end: number }
export interface SpokenLine { readonly start: number; readonly end: number; readonly words: readonly Word[] }
/** The voice is the clock: every cut and gag is anchored to a spoken word. */
export interface Timing { readonly duration: number; readonly lines: readonly SpokenLine[] }

/** One line of a render machine's output. */
export interface ChunkProgress {
  readonly frame: number; readonly framesDone: number;
  /** A small JPEG in base64, for showing the reel while it is being made. */
  readonly preview: string;
  /** Only on the last line, and only from the one chunk whose frames include the cover's moment: the finished JPEG on the machine, to hand to `finish-reel.ts --cover`. */
  readonly cover?: string;
}

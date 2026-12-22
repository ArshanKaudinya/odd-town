/** One line of a render machine's output. `preview` is a small JPEG in base64, for showing the reel while it is being made. */
export interface ChunkProgress { readonly frame: number; readonly framesDone: number; readonly preview: string }

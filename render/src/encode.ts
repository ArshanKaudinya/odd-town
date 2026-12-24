import { spawn } from "node:child_process";
import { once } from "node:events";
import type { Renderer } from "./styles/index.ts";
import { FPS, HEIGHT, WIDTH } from "./timing.ts";

/** Fixed settings on every machine, so chunks join without re-encoding. Paper grain would take twice the data that anybody could see, so there is a ceiling. */
const ENCODING = ["-c:v", "libx264", "-preset", "slow", "-rc-lookahead", "20", "-crf", "18", "-maxrate", "6M", "-bufsize", "6M", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-g", `${FPS}`, "-threads", "1", "-video_track_timescale", "15360"];

export const encodeFrames = async (renderer: Renderer, from: number, to: number, file: string, onFrame: (frame: number, drawn: Buffer) => Promise<void>) => {
  const input = renderer.pixelFormat === "rgba"
    ? ["-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${WIDTH}x${HEIGHT}`, "-r", `${FPS}`, "-i", "-"]
    : ["-f", "image2pipe", "-c:v", "mjpeg", "-r", `${FPS}`, "-i", "-"];
  const ffmpeg = spawn("ffmpeg", ["-v", "error", "-y", ...input, "-vf", "scale=out_color_matrix=bt709:out_range=tv", ...ENCODING, file], { stdio: ["pipe", "inherit", "inherit"] });
  const exited = once(ffmpeg, "exit");
  for (let i = from; i < to; i++) {
    const drawn = await renderer.frame(i);
    if (!ffmpeg.stdin.write(drawn)) await once(ffmpeg.stdin, "drain");
    await onFrame(i, drawn);
  }
  ffmpeg.stdin.end();
  const [code] = await exited;
  if (code !== 0) throw new Error(`ffmpeg exited with ${code}`);
};

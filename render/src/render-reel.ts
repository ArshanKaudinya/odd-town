/**
 * Renders a whole reel the way production does, on local one-CPU Linux containers, and measures the cost.
 * docker build -t reel-render . && node src/render-reel.ts <style> <sample> [machines]
 */
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { frameCount } from "./production.ts";
import { isStyle, STYLES } from "./style-names.ts";

const run = promisify(execFile);
const [style = "", sample = "", machineArgument = "8"] = process.argv.slice(2);
if (!isStyle(style) || !sample) throw new Error(`usage: render-reel.ts <${STYLES.join("|")}> <sample> [machines]`);
const machines = Number(machineArgument);
const root = new URL("..", import.meta.url).pathname;
const reel = `out/${sample}/${style}`;
const production = `out/${sample}/production.json`;
const frames = frameCount(JSON.parse(readFileSync(root + production, "utf8")));
rmSync(root + reel, { recursive: true, force: true });
mkdirSync(root + reel, { recursive: true });

const machine = (command: string) => run("docker", ["run", "--rm", "--cpus=1", "--memory=1g", "-v", `${root}out:/render/out`, "-v", `${root}src:/render/src:ro`, "reel-render", "sh", "-c", command], { maxBuffer: 1 << 28 });
const seconds = async <T>(job: () => Promise<T>) => {
  const started = performance.now();
  return { result: await job(), elapsed: (performance.now() - started) / 1000 };
};

const bounds = Array.from({ length: machines + 1 }, (_, i) => Math.round((i * frames) / machines));
const chunk = (i: number) => `${reel}/chunk-${String(i).padStart(2, "0")}.mp4`;
const chunks = await seconds(() => Promise.all(bounds.slice(1).map(async (to, i) => {
  const { stdout } = await machine(`node src/render-chunk.ts ${style} ${production} ${bounds[i]} ${to} ${chunk(i)} > /dev/null && cat /sys/fs/cgroup/cpu.stat /sys/fs/cgroup/memory.peak`);
  return { cpuSeconds: Number(/usage_usec (\d+)/.exec(stdout)![1]) / 1e6, peakMemoryMb: Number(stdout.trim().split("\n").at(-1)) / 2 ** 20 };
})));
const finish = await seconds(() => machine(`node src/finish-reel.ts ${production} out/${sample}/voice.pcm ${reel}.mp4 ${reel}.jpg ${chunks.result.map((_, i) => chunk(i)).join(" ")}`));
rmSync(root + reel, { recursive: true });

const report = {
  style, sample, machines, frames,
  waitSeconds: chunks.elapsed + finish.elapsed, finishSeconds: finish.elapsed,
  cpuSecondsPerFrame: chunks.result.reduce((sum, c) => sum + c.cpuSeconds, 0) / frames,
  peakMemoryMb: Math.max(...chunks.result.map((c) => c.peakMemoryMb)),
};
writeFileSync(`${root}${reel}.json`, JSON.stringify(report, null, 2));
console.table(Object.entries(report).map(([measure, value]) => ({ measure, value: typeof value === "number" ? Number(value.toFixed(3)) : value })));

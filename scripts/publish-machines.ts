/** Builds the render machine image on Daytona and points the current Convex deployment at it. Pass --prod for production. */
import { Daytona } from "@daytona/sdk";
import { Image } from "@daytona/sdk/v0";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { globSync, readFileSync, statSync } from "node:fs";

const deployment = process.argv.includes("--prod") ? ["--prod"] : [];
const convexEnv = (...options: string[]) => execFileSync("npx", ["convex", "env", ...deployment, ...options], { encoding: "utf8" }).trim();

const BUILD_SECONDS = 1200;
const CONTEXT = "render";
const INGREDIENTS = ["Dockerfile", ".dockerignore", "package.json", "package-lock.json", "src/**/*", "assets/**/*"];
const files = globSync(INGREDIENTS, { cwd: CONTEXT, exclude: ["**/*.test.ts"] }).filter((file) => statSync(`${CONTEXT}/${file}`).isFile()).sort();
const fingerprint = createHash("sha256");
for (const file of files) fingerprint.update(file).update(readFileSync(`${CONTEXT}/${file}`));
/** The name follows the contents, so a reel in progress never changes machines halfway. */
const name = `reel-render-${fingerprint.digest("hex").slice(0, 12)}`;

const daytona = new Daytona({ apiKey: convexEnv("get", "DAYTONA_API_KEY") });
const alreadyBuilt = (await daytona.v0.snapshot.list()).items.some((snapshot) => snapshot.name === name && snapshot.state === "active");
if (!alreadyBuilt) {
  console.log(`Building ${name}. This takes a few minutes.`);
  await daytona.v0.snapshot.create(
    { name, image: Image.fromDockerfile(`${CONTEXT}/Dockerfile`), resources: { cpu: 1, memory: 1, disk: 3 } },
    { timeout: BUILD_SECONDS, onLogs: (text) => process.stdout.write(text) },
  );
}
await daytona.close();
convexEnv("set", "RENDER_IMAGE", name);
console.log(`Reels now render on ${name}.`);

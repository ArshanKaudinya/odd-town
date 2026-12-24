/** Fetches files from storage and sends files there: move-files.ts <moves.json> */
import { readFileSync } from "node:fs";
import { move, type Move } from "./storage.ts";

const [list] = process.argv.slice(2);
if (!list) throw new Error("usage: move-files.ts <moves.json>");
const moves: Move[] = JSON.parse(readFileSync(list, "utf8"));
await Promise.all(moves.map((file) => move(file)));

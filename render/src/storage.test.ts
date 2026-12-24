import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { move } from "./storage.ts";

const withStorage = async (answer: RequestListener, work: (link: string, folder: string) => Promise<void>) => {
  const folder = mkdtempSync(join(tmpdir(), "storage-"));
  const server = createServer(answer);
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  try {
    await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}/reel?signature=secret`, folder);
  } finally {
    server.close();
    rmSync(folder, { recursive: true });
  }
};

test("a file arrives in storage whole, with its type and how long it may be kept", async () => {
  const got: Buffer[] = [];
  let asked: unknown;
  await withStorage(async (request, response) => {
    asked = [request.method, request.headers["content-type"], request.headers["cache-control"], request.headers["content-length"]];
    for await (const part of request) got.push(part);
    response.end();
  }, async (link, folder) => {
    writeFileSync(join(folder, "reel.mp4"), "a whole reel");
    await move({ file: join(folder, "reel.mp4"), link, storedAs: { type: "video/mp4", cacheControl: "immutable" } });
  });
  assert.deepEqual(asked, ["PUT", "video/mp4", "immutable", "12"]);
  assert.equal(Buffer.concat(got).toString(), "a whole reel");
});

test("storage that is busy for a moment is asked again", async () => {
  let asked = 0;
  await withStorage((_, response) => { response.statusCode = ++asked < 3 ? 503 : 200; response.end("piece"); }, async (link, folder) => {
    await move({ file: join(folder, "piece.mp4"), link }, 1);
    assert.equal(readFileSync(join(folder, "piece.mp4"), "utf8"), "piece");
  });
  assert.equal(asked, 3);
});

test("a refusal is final, and says which file without giving its link away", async () => {
  let asked = 0;
  await withStorage((_, response) => { asked++; response.statusCode = 404; response.end(); }, async (link, folder) => {
    await assert.rejects(move({ file: join(folder, "piece.mp4"), link }, 1), (error: Error) => error.message === "storage answered 404 for piece.mp4");
  });
  assert.equal(asked, 1);
});

test("storage that stays down is given up on", async () => {
  let asked = 0;
  await withStorage((_, response) => { asked++; response.statusCode = 500; response.end(); }, async (link, folder) => {
    await assert.rejects(move({ file: join(folder, "piece.mp4"), link }, 1), /answered 500/);
  });
  assert.equal(asked, 3);
});

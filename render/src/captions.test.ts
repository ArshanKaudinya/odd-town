import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import assert from "node:assert/strict";
import { test } from "node:test";
import { captionsOf, isSmall } from "./captions.ts";
import type { Staged } from "./director.ts";
import { BOLD_FONT, createOverlay, PAPER_FONT, type OverlayLook } from "./overlay.ts";
import type { Production } from "./production.ts";
import { SAMPLES } from "./samples.ts";
import { wordsOf } from "./story-spec.ts";
import { HEIGHT, WIDTH } from "./timing.ts";

const WORD_SECONDS = 0.3;
const ENDING = 0.8;
/** The first sample's first shot, once for every line given, said at an even pace. */
const spoken = (lines: readonly { readonly text: string; readonly highlight?: string }[], title = "Kevin"): Production => {
  const sample = SAMPLES["cats-and-tables"];
  const [{ shots: [shot] }] = sample.lines;
  let t = 0;
  const timed = lines.map(({ text }) => {
    const words = wordsOf(text).map((word) => ({ text: word, start: t, end: (t += WORD_SECONDS) }));
    return { start: words[0]!.start, end: t, words };
  });
  return {
    story: { ...sample, title, lines: lines.map(({ text, highlight = "" }) => ({ text, highlight, shots: [{ ...shot!, startWord: 0, hitWord: 0, sticker: "", acts: [], exhibits: [] }] })) },
    timing: { duration: t + ENDING, lines: timed },
  };
};
const written = (production: Production, charactersPerLine = 13) => captionsOf(production, charactersPerLine).map(({ lines }) => lines.map((words) => words.map(({ text }) => text).join(" ")));

test("captions carry every word once, in order, on one or two lines that fit", () => {
  for (const { lines } of Object.values(SAMPLES)) {
    const production = spoken(lines);
    const captions = written(production);
    assert.equal(captions.flat().join(" "), lines.map(({ text }) => text.toUpperCase()).join(" "));
    for (const caption of captions) {
      assert.ok(caption.length <= 2);
      for (const line of caption) assert.ok(line.length <= 13 || !line.includes(" "), line);
    }
  }
});

test("no caption ends on a word that leans on the next", () => {
  for (const { lines } of Object.values(SAMPLES)) for (const caption of captionsOf(spoken(lines), 13)) {
    const { text } = caption.lines.at(-1)!.at(-1)!;
    assert.ok(/[.?!,]$/.test(text) || !isSmall(text), `${text} at ${caption.end}`);
  }
});

test("a highlighted phrase stays in one caption when it fits in one", () => {
  const captions = captionsOf(spoken([{ text: "He is about to ruin a perfectly good glass of water.", highlight: "glass of water" }]), 13);
  assert.equal(captions.filter(({ lines }) => lines.flat().some(({ key }) => key)).length, 1);
});

test("the last caption stays until the reel ends", () => {
  const production = spoken([{ text: "One tap." }, { text: "Kevin has noticed the vase." }]);
  assert.equal(captionsOf(production, 13).at(-1)!.end, production.timing.duration);
});

test("whatever is written stays below every face, above the platform's own words and out from under its buttons", () => {
  for (const [name, file] of [[PAPER_FONT, "LilitaOne-Regular.ttf"], [BOLD_FONT, "DejaVuSans-Bold.ttf"]] as const) GlobalFonts.registerFromPath(new URL(`../assets/fonts/${file}`, import.meta.url).pathname, name);
  const production = spoken([{ text: "Incomprehensibilities, wwwwwwwwwwwwwwwwwwwwwwwwwwwww and mammoth women warming mummies." }]);
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  for (const look of ["paper", "bold", "storybook"] satisfies OverlayLook[]) {
    const draw = createOverlay(production, look);
    for (let t = 1.55; t < production.timing.duration; t += 0.1) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      draw(ctx as unknown as CanvasRenderingContext2D, { t } as Staged, false);
      const { data } = ctx.getImageData(0, 0, WIDTH, HEIGHT);
      for (let i = 3; i < data.length; i += 4) if (data[i]! > 40) {
        const [x, y] = [((i - 3) / 4) % WIDTH, Math.floor((i - 3) / 4 / WIDTH)];
        assert.ok(x >= 90 && x <= WIDTH - 90 && y >= 1280 && y <= 1560, `${look} draws at ${x}, ${y} at ${t.toFixed(2)} s`);
      }
    }
  }
});

test("words of a script read from right to left are written in that order", () => {
  const written = (text: string) => {
    const ctx = createCanvas(WIDTH, HEIGHT).getContext("2d");
    const at = new Map<string, number>();
    ctx.fillText = (word: string, x: number) => void at.set(word, x);
    createOverlay(spoken([{ text }]), "bold")(ctx as unknown as CanvasRenderingContext2D, { t: 1.55 } as Staged, false);
    return [...at].sort(([, a], [, b]) => a - b).map(([word]) => word);
  };
  assert.deepEqual(written("One two six"), ["ONE", "TWO", "SIX"]);
  assert.deepEqual(written("אחת שתי שלש"), ["שלש", "שתי", "אחת"]);
});

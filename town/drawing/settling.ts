/** Makes a described thing one that could stand somewhere: its solids are of a sensible size, stand on the floor and touch each other. */
import type { Piece, Thing } from "./vocabulary.ts";

const SIZES = [0.01, 8] as const;
const MOST_TEXT = 14;
const REACH = 0.15;
const touching = (a: Piece, b: Piece) =>
  Math.abs(a.x - b.x) <= (a.width + b.width) / 2 + REACH && Math.abs(a.z - b.z) <= (a.depth + b.depth) / 2 + REACH
  && a.y <= b.y + b.height + REACH && b.y <= a.y + a.height + REACH;
/** Pieces that hang in the air, joined to nothing. */
const loosePieces = (pieces: readonly Piece[]) => {
  const joined = new Set<Piece>(pieces.slice(0, 1));
  for (const piece of joined) for (const other of pieces) if (touching(piece, other)) joined.add(other);
  return pieces.filter((piece) => !joined.has(piece));
};

/** How far `from` must move along one axis for its span to reach the span of `to`. */
const reachAcross = (from: readonly [number, number], to: readonly [number, number]) => (from[0] > to[1] ? to[1] - from[0] : from[1] < to[0] ? to[0] - from[1] : 0);
const spansOf = (p: Piece) => [[p.x - p.width / 2, p.x + p.width / 2], [p.y, p.y + p.height], [p.z - p.depth / 2, p.z + p.depth / 2]] as const;
/** Slides every floating piece the shortest way until it meets the rest of its thing. */
const joinedUp = (pieces: readonly Piece[]): Piece[] => {
  const settled = [...pieces];
  for (let loose = loosePieces(settled); loose.length; loose = loosePieces(settled)) {
    const joined = settled.filter((piece) => !loose.includes(piece));
    const moves = loose.flatMap((piece) => joined.map((to) => {
      const [a, b] = [spansOf(piece), spansOf(to)];
      const [x, y, z] = [reachAcross(a[0], b[0]), reachAcross(a[1], b[1]), reachAcross(a[2], b[2])];
      return { piece, x, y, z, distance: Math.hypot(x, y, z) };
    }));
    const { piece, x, y, z } = moves.reduce((best, move) => (move.distance < best.distance ? move : best));
    settled[settled.indexOf(piece)] = { ...piece, x: piece.x + x, y: piece.y + y, z: piece.z + z };
  }
  return settled;
};

const held = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value || 0));
/** Stands a thing on the floor and centres it, wherever its writer put it. */
const grounded = (pieces: Piece[]): Piece[] => {
  if (!pieces.length) return pieces;
  const middle = (low: (p: Piece) => number, high: (p: Piece) => number) => (Math.min(...pieces.map(low)) + Math.max(...pieces.map(high))) / 2;
  const [x, z] = [middle((p) => p.x - p.width / 2, (p) => p.x + p.width / 2), middle((p) => p.z - p.depth / 2, (p) => p.z + p.depth / 2)];
  const floor = Math.min(...pieces.map((p) => p.y));
  return pieces.map((p) => ({ ...p, x: p.x - x, y: p.y - floor, z: p.z - z }));
};
/** As many whole words as there is room for. */
const fitting = (text: string, most: number) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  while (words.length > 1 && words.join(" ").length > most) words.pop();
  return words.join(" ").slice(0, most);
};
const turned = (degrees: number) => (((degrees + 180) % 360) + 360) % 360 - 180;

const tidiedPiece = (piece: Piece): Piece => {
  const size = (value: number) => held(value, SIZES);
  return { ...piece, width: size(piece.width), height: size(piece.height), depth: size(piece.depth), tilt: turned(piece.tilt), text: fitting(piece.text, MOST_TEXT) };
};

export const settledThing = (thing: Thing): Thing =>
  ({ ...thing, text: fitting(thing.text, MOST_TEXT), pieces: thing.base === "custom" ? grounded(joinedUp(thing.pieces.map(tidiedPiece))) : [] });

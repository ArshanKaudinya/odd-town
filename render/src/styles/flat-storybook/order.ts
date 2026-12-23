/** What covers what. Everything on the page is a flat piece with a place in the scene, and pieces are laid down one over another. */
export interface Piece {
  /** Pieces of one owner keep the order of their `rank`. */ readonly owner: number; readonly rank: number;
  /** Metres away along the ground. */ readonly near: number; readonly far: number;
  /** Metres above the ground. */ readonly low: number; readonly high: number;
  /** On the page, in pixels. */ readonly left: number; readonly top: number; readonly right: number; readonly bottom: number;
  /** The owner of whatever this piece holds or touches, which it always covers. */ readonly over?: number;
}

/** Pieces may sink into one another this far, in metres, and still count as resting on top of each other, or as one behind the other. */
const SUNK = 0.07;
const SLACK = 0.04;
const comesFirst = (a: Piece, b: Piece): boolean => {
  if (a.owner === b.owner) return a.rank < b.rank;
  if (b.over === a.owner) return true;
  if (a.over === b.owner) return false;
  const [behind, before] = [a.near >= b.far - SLACK, b.near >= a.far - SLACK];
  if (behind !== before) return behind;
  const [under, above] = [a.high <= b.low + SUNK, b.high <= a.low + SUNK];
  if (under !== above) return under;
  return a.near + a.far > b.near + b.far;
};
const overlap = (a: Piece, b: Piece) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Furthest first. Stays with one owner for as long as it can, so that its pieces can share a contour. */
export const layered = <T extends Piece>(pieces: readonly T[]): T[] => {
  /** How many pieces each waits for: of its own owner, and of others. */
  const [own, others] = [pieces.map(() => 0), pieces.map(() => 0)];
  const covers = pieces.map((): number[] => []);
  const waits = (i: number, j: number) => (pieces[i]!.owner === pieces[j]!.owner ? own : others);
  pieces.forEach((a, i) => {
    for (let j = i + 1; j < pieces.length; j++) {
      const b = pieces[j]!;
      if (!overlap(a, b)) continue;
      const [first, second] = comesFirst(a, b) ? [i, j] : [j, i];
      covers[first]!.push(second);
      waits(first, second)[second]!++;
    }
  });
  const left = new Set(pieces.keys());
  const order: T[] = [];
  const furthest = (candidates: readonly number[]) => candidates.reduce((best, i) => (pieces[i]!.far > pieces[best]!.far ? i : best));
  /** Without the pieces that only wait for a ring and are not part of one. */
  const inRings = () => {
    const core = new Set(left);
    for (let size = 0; size !== core.size;) { size = core.size; for (const i of core) if (!covers[i]!.some((j) => core.has(j))) core.delete(i); }
    return core;
  };
  while (left.size) {
    const free = [...left].filter((i) => own[i] === 0 && others[i] === 0);
    const owner = order.at(-1)?.owner;
    /** Pieces of several owners can cover each other in a ring. Then the furthest of them goes first, but nobody is ever taken apart. */
    const chosen = free.find((i) => pieces[i]!.owner === owner) ?? furthest(free.length ? free : [...inRings()].filter((i) => own[i] === 0));
    left.delete(chosen);
    for (const covered of covers[chosen]!) waits(chosen, covered)[covered]!--;
    order.push(pieces[chosen]!);
  }
  return order;
};

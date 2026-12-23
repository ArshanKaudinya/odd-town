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
/** Square pixels in which two pieces can cover each other. */
const shared = (a: Piece, b: Piece) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** Furthest first. Stays with one owner for as long as it can, so that its pieces can share a contour. */
export const layered = <T extends Piece>(pieces: readonly T[]): T[] => {
  /** For each piece, the pieces that go over it, and how many it goes over itself. */
  const covers = pieces.map(() => new Set<number>());
  const waiting = pieces.map(() => 0);
  pieces.forEach((a, i) => {
    for (let j = i + 1; j < pieces.length; j++) {
      const b = pieces[j]!;
      if (shared(a, b) === 0) continue;
      const [first, second] = comesFirst(a, b) ? [i, j] : [j, i];
      covers[first]!.add(second);
      waiting[second]!++;
    }
  });
  const left = new Set(pieces.keys());
  /** Pieces of several owners can cover each other in a ring. It is opened where it shows least, but never within one owner, nor between a hand and what it holds. */
  const openRing = () => {
    const ring = new Set(left);
    for (let size = 0; size !== ring.size;) { size = ring.size; for (const i of ring) if (![...covers[i]!].some((j) => ring.has(j))) ring.delete(i); }
    const cost = (i: number, j: number) => (pieces[j]!.over === pieces[i]!.owner ? Number.MAX_VALUE : shared(pieces[i]!, pieces[j]!));
    const links = [...ring].flatMap((i) => [...covers[i]!].filter((j) => ring.has(j) && pieces[i]!.owner !== pieces[j]!.owner).map((j) => ({ i, j, cost: cost(i, j) })));
    const { i, j } = links.reduce((least, link) => (link.cost < least.cost ? link : least));
    covers[i]!.delete(j);
    waiting[j]!--;
  };
  const order: T[] = [];
  while (left.size) {
    const free = [...left].filter((i) => waiting[i] === 0);
    if (!free.length) { openRing(); continue; }
    const owner = order.at(-1)?.owner;
    const chosen = free.find((i) => pieces[i]!.owner === owner) ?? free.reduce((best, i) => (pieces[i]!.far > pieces[best]!.far ? i : best));
    left.delete(chosen);
    for (const covered of covers[chosen]!) waiting[covered]!--;
    order.push(pieces[chosen]!);
  }
  return order;
};

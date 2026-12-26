import { useState } from "react";
import { dealt, kept, type Quick, type QuickNow } from "@/lib/town-quick";
import { nearestSecret } from "@/lib/town-secrets";
import type { Snapshot } from "@/town/live/engine";
import { shortCard } from "./wording";

/** The quick buttons, and the secret behind the golden one. They are kept here, so that they are still the same after a talk. */
export const useQuick = (looks: Snapshot | null, isOut: (who: string) => boolean, /** They have settled in, so there is room for something on the side. */ seeksSecrets: boolean) => {
  const [turn, setTurn] = useState(0);
  const [row, setRow] = useState<readonly Quick[]>();
  const [used, setUsed] = useState<string>();
  const secret = seeksSecrets && looks?.seeking ? nearestSecret(looks.seeking, turn) : undefined;
  const nowAt = ({ around, at, story, time }: Snapshot, life: NonNullable<Snapshot["ownLife"]>): QuickNow => ({ life: { ...life, bonds: life.bonds.map(shortCard) }, around: around.map(shortCard), at, wanted: story?.task && !story.task.isDone ? story.task.deeds : [], time, turn, hasSecret: secret !== undefined, isOut });
  const now = looks?.ownLife && nowAt(looks, looks.ownLife);
  const next = now && (row ? kept(row, now, used) : dealt(now));
  if (next && next !== row) setRow(next);
  if (used) setUsed(undefined);
  return {
    row: next ?? [], secret,
    /** Something else takes its place. */
    use: ({ id }: Quick) => setUsed(id),
    /** All of them make way for others. */
    shuffle: () => { if (!now) return; setTurn(turn + 1); setRow(dealt({ ...now, turn: turn + 1 }, row)); },
  };
};
export type QuickRow = ReturnType<typeof useQuick>;

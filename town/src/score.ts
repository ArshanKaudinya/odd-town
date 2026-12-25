/** The only score there is: what real people did. One visit is one person on one day. */
export interface Visit { readonly who: string; readonly day: number; readonly seconds: number }
export interface Score { readonly viewers: number; readonly minutesAVisit: number; /** Nothing until somebody has had a next day to come back on. */ readonly backNextDay: number | undefined; readonly ideasPer100: number }

export const isVisit = (value: unknown): value is Visit => {
  const { who, day, seconds } = (value ?? {}) as Record<string, unknown>;
  return typeof who === "string" && Number.isInteger(day) && typeof seconds === "number" && seconds >= 0 && seconds <= 86400;
};
export const scoreOf = (visits: readonly Visit[], ideas: number, today: number): Score | undefined => {
  if (!visits.length) return undefined;
  const days = new Map<string, Visit[]>();
  for (const visit of visits) days.set(visit.who, [...(days.get(visit.who) ?? []), visit]);
  const first = [...days.values()].map((all) => ({ start: Math.min(...all.map(({ day }) => day)), all }));
  const hadNextDay = first.filter(({ start }) => start + 1 < today);
  return {
    viewers: days.size,
    minutesAVisit: visits.reduce((sum, { seconds }) => sum + seconds, 0) / 60 / visits.length,
    backNextDay: hadNextDay.length ? hadNextDay.filter(({ start, all }) => all.some(({ day }) => day === start + 1)).length / hadNextDay.length : undefined,
    ideasPer100: (ideas / days.size) * 100,
  };
};

const clock = (seconds: number) => {
  const total = Math.round(seconds * 1000);
  const [hours, minutes, rest] = [Math.floor(total / 3_600_000), Math.floor(total / 60_000) % 60, total % 60_000];
  const two = (part: number) => String(part).padStart(2, "0");
  return `${two(hours)}:${two(minutes)}:${two(Math.floor(rest / 1000))},${String(rest % 1000).padStart(3, "0")}`;
};

/** An .srt file in which each line stays up until the next one starts. */
export const subtitlesOf = (texts: readonly string[], lineStarts: readonly number[], seconds: number) =>
  texts.map((text, i) => `${i + 1}\n${clock(lineStarts[i]!)} --> ${clock(lineStarts[i + 1] ?? seconds)}\n${text}\n`).join("\n");

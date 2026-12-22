interface Step { readonly name: string; readonly usually?: string; readonly width?: string }

/** What is done, what is happening and what comes next. While everything waits, nothing is happening yet. */
export const Steps = ({ steps, at, waiting = false }: { steps: readonly Step[]; at: number; waiting?: boolean }) => (
  <ol className="ot-steps" style={{ gridTemplateColumns: steps.map(({ width = "1fr" }) => width).join(" ") }} aria-label="Progress">
    {steps.map(({ name, usually }, i) => (
      <li key={name} className={i < at ? "is-done" : i === at && !waiting ? "is-now" : ""} aria-current={i === at && !waiting ? "step" : undefined}><b>{name}</b>{i < at ? "Done" : usually ?? (i === at && !waiting ? "Now" : "Next")}</li>
    ))}
  </ol>
);

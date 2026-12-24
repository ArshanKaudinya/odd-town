interface Step { readonly name: string; readonly usually?: string; readonly width?: string }

/** What is done, what is happening and what comes next. While everything waits, nothing is happening yet. */
export const Steps = ({ steps, at, waiting = false }: { steps: readonly Step[]; at: number; waiting?: boolean }) => (
  <ol className="ot-steps" style={{ gridTemplateColumns: steps.map(({ width = "1fr" }) => width).join(" ") }} aria-label="Progress">
    {steps.map(({ name, usually }, i) => {
      if (i < at) return <li key={name} className="is-done"><b>{name}</b>Done</li>;
      if (i === at && !waiting) return <li key={name} className="is-now" aria-current="step"><b>{name}</b>{usually ? `Now. ${usually}` : "Now"}</li>;
      return <li key={name}><b>{name}</b>{usually ?? "Next"}</li>;
    })}
  </ol>
);

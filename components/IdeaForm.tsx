"use client";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import { USUAL_OPTIONS } from "@/convex/options";
import { useAttempt } from "@/lib/attempt";
import { PRODUCT } from "@/lib/product";
import { useQueryOr } from "@/lib/use-query-or";
import { useVisitor } from "@/lib/visitor";
import { STYLES, type Style } from "../render/src/style-names.ts";
import { Alert } from "./Alert";
import { MoreOptions } from "./MoreOptions";
import { StyleCarousel } from "./StyleCarousel";

/** None of these may match a sample reel: the writer has read those, and would repeat them. */
const STARTERS = ["How to survive a Monday meeting", "Why octopuses have three hearts", "A dragon who is allergic to smoke"];

export const IdeaForm = () => {
  const visitor = useVisitor();
  const router = useRouter();
  const create = useMutation(api.reels.create);
  const { attempt, problem } = useAttempt();
  const [idea, setIdea] = useState("");
  const usual = useQueryOr(api.settings.mine, visitor ? { visitor } : "skip", { style: STYLES[0] });
  const [picked, setPicked] = useState<Style | null>(null);
  /** Unknown until the saved settings arrive. Showing a guess would pass it off as the visitor’s choice. */
  const style = picked ?? usual?.style;
  const [options, setOptions] = useState(USUAL_OPTIONS);
  const [sent, setSent] = useState(false);
  const opening = useRef(false);
  const [missing, setMissing] = useState(false);

  const write = (text: string) => {
    setIdea(text);
    setMissing(false);
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (sent) return;
    if (idea.trim().length < 3) return setMissing(true);
    setSent(true);
  };
  const open = useEffectEvent(() => {
    if (!visitor || !style || opening.current) return;
    opening.current = true;
    attempt(async () => router.push(`/reels/${await create({ visitor, idea, style, options })}`)).then((opened) => {
      if (opened) return;
      opening.current = false;
      setSent(false);
    });
  });
  /** A press that comes before the visitor or their style is known goes through once both are. */
  const ready = Boolean(visitor && style);
  useEffect(() => { if (sent && ready) open(); }, [sent, ready]);
  const alert = missing ? "Add an idea first. A few words is enough." : problem;

  return (
    <form className="ot-wrap ot-hero" onSubmit={send} noValidate>
      <h1>{PRODUCT.promise}</h1>
      <div className="ot-idea">
        <label htmlFor="idea">What’s your reel about?</label>
        <textarea
          id="idea" className="ot-field" rows={2} placeholder="Why cats knock everything off tables"
          value={idea} onChange={(event) => write(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.form!.requestSubmit();
          }}
        />
        <div className="ot-starters" role="group" aria-label="Starter ideas">
          {STARTERS.map((starter) => <button key={starter} type="button" className="ot-chip" onClick={() => write(starter)}>{starter}</button>)}
        </div>
        <MoreOptions style={style ?? STYLES[0]} options={options} onChange={setOptions} />
      </div>
      <StyleCarousel chosen={style} onChoose={setPicked} />
      <div className="ot-go">
        {alert && <Alert>{alert}</Alert>}
        <button type="submit" className={`ot-btn ot-btn--pop${sent ? " is-down" : ""}`} disabled={sent}>{sent ? "Opening your reel" : "Write the script"}</button>
      </div>
    </form>
  );
};

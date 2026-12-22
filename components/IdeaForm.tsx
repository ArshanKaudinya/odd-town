"use client";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import { USUAL_OPTIONS } from "@/convex/options";
import { useAttempt } from "@/lib/attempt";
import { PRODUCT } from "@/lib/product";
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
  const { attempt, problem, busy } = useAttempt();
  const [idea, setIdea] = useState("");
  const usual = useQuery(api.settings.mine, visitor ? { visitor } : "skip");
  const [picked, setPicked] = useState<Style | null>(null);
  const style = picked ?? usual?.style ?? STYLES[0];
  const [options, setOptions] = useState(USUAL_OPTIONS);
  const [opening, setOpening] = useState(false);
  const [missing, setMissing] = useState(false);

  const write = (text: string) => {
    setIdea(text);
    setMissing(false);
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (idea.trim().length < 3) return setMissing(true);
    if (!visitor || busy || opening) return;
    await attempt(async () => {
      const reelId = await create({ visitor, idea, style, options });
      setOpening(true);
      router.push(`/reels/${reelId}`);
    });
  };
  const alert = missing ? "Add an idea first. A few words is enough." : problem;
  const working = busy || opening;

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
        <MoreOptions options={options} onChange={setOptions} />
      </div>
      <StyleCarousel chosen={style} onChoose={setPicked} />
      <div className="ot-go">
        {alert && <Alert>{alert}</Alert>}
        <button type="submit" className={`ot-btn ot-btn--pop${working ? " is-down" : ""}`} disabled={working}>{working ? "Opening your reel" : "Write the script"}</button>
      </div>
    </form>
  );
};

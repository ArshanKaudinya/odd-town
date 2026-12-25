"use client";
import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useLiveTown } from "@/lib/live-town";
import { useVisitor } from "@/lib/visitor";
import type { Moment } from "@/town/live/engine";
import { Alert } from "../Alert";
import { MakeResident } from "./MakeResident";
import { Orders } from "./Orders";
import { ResidentCard } from "./ResidentCard";
import { SendIdea } from "./SendIdea";
import { TownLog } from "./TownLog";
import { TownMap } from "./TownMap";
import { Trackers } from "./Trackers";

export const LiveTown = () => {
  const visitor = useVisitor();
  const [picked, setPicked] = useState<string>();
  const [plot, setPlot] = useState<string>();
  const [hasSound, setHasSound] = useState(false);
  const { canvas, town, looks, failed, watching, isOld } = useLiveTown((who) => setPicked(who));
  const mine = useQuery(api.town.residents.mine, visitor ? { visitor } : "skip");
  const toPicture = () => canvas.current?.scrollIntoView({ block: "center" });
  const follow = (who: string) => { town?.goLive(); town?.follow(who); setPicked(who); toPicture(); };
  const replay = (moment: Moment) => { town?.replay(moment); toPicture(); };
  const visit = (x: number) => { town?.goLive(); town?.lookAt(x); toPicture(); };
  const toggleSound = async () => { if (!town) return; if (town.sound.isOn()) await town.sound.turnOff(); else await town.sound.turnOn().catch(() => {}); setHasSound(town.sound.isOn()); };
  const director = looks?.view.kind === "director";

  return (
    <main className="ot-wrap tl">
      <header className="tl-head">
        <h1>The live town</h1>
        {looks && <p className="ot-soft">Day {looks.day}, {looks.clock}. {watching > 1 ? `${watching} people are watching.` : "You are watching."} {looks.population} residents.</p>}
      </header>
      {isOld && <p role="status">The town has new stories. This page will reload in a moment.</p>}
      {failed && <Alert>The town could not be opened. Reload the page to try again.</Alert>}
      <section className="tl-stage" aria-label="The town, live">
        <canvas ref={canvas} width={1920} height={1080} aria-hidden="true" />
        {!looks && !failed && <p className="tl-loading" role="status">Opening the town…</p>}
        {looks?.past && <p className="tl-past">Earlier, {looks.past.clock}: {looks.past.title} <button type="button" className="ot-link" onClick={() => { town?.goLive(); town?.direct(); }}>Back to live</button></p>}
      </section>
      <p className="ot-hide" aria-live="polite">{looks?.said}</p>
      <div className="tl-controls">
        <button type="button" className="ot-btn" aria-pressed={director} onClick={() => { town?.goLive(); town?.direct(); }}>Follow the action</button>
        <button type="button" className="ot-btn" aria-label="Look left" onClick={() => town?.step(-9)}>←</button>
        <button type="button" className="ot-btn" aria-label="Look right" onClick={() => town?.step(9)}>→</button>
        <button type="button" className="ot-btn" aria-label="Closer" onClick={() => town?.zoom(0.7)}>+</button>
        <button type="button" className="ot-btn" aria-label="Further away" onClick={() => town?.zoom(1.4)}>−</button>
        <button type="button" className="ot-btn" aria-pressed={hasSound} onClick={toggleSound}>{hasSound ? "Sound off" : "Sound on"}</button>
        <button type="button" className="ot-btn" onClick={() => void canvas.current?.requestFullscreen?.().catch(() => {})}>Full screen</button>
      </div>
      <p className="ot-soft ot-small">Drag the picture to walk along the road. Press on somebody to see who they are.</p>
      {town && looks && (
        <div className="tl-columns">
          <div>
            {picked && <ResidentCard town={town} id={picked} onFollow={follow} onPick={setPicked} onReplay={replay} onClose={() => setPicked(undefined)} />}
            <SendIdea town={town} x={looks.view.x} time={looks.time} place={looks.streets[looks.view.stretch]?.name ?? "Main Street"} onVisit={visit} />
            {mine?.map((resident) => <Orders key={resident.id} resident={resident} town={town} x={looks.view.x} onFollow={follow} />)}
            {mine && mine.length < 3 && <MakeResident plot={plot} place={looks.streets.find(({ free }) => plot && free.includes(plot))?.name} onMade={(id) => { setPlot(undefined); follow(id); }} />}
            <TownLog town={town} mine={mine ?? []} onReplay={replay} />
          </div>
          <div>
            <TownMap streets={looks.streets} at={looks.view.stretch} plot={plot} canBuild={(mine?.length ?? 0) < 3} onVisit={visit} onPlot={(chosen) => { setPlot(chosen); const x = town.plotAt(chosen); if (x !== undefined) visit(x); }} />
            <Trackers looks={looks} onVisit={visit} onReplay={replay} onPick={follow} />
          </div>
        </div>
      )}
    </main>
  );
};

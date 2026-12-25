import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { LiveTown, Ring as Held } from "@/town/live/engine";
import { CoinIcon } from "./icons";

export interface Choice { readonly key: string; readonly label: string; readonly picture: ReactNode; readonly price?: number; readonly isMain?: boolean; /** It would turn out to be more than it says. */ readonly isSecret?: boolean; readonly onPress: () => void }
/** Pixels from the middle to the buttons, how much of them is beyond that, and from one to the next below it. On a narrow page they are closer, to stay clear of its edges by this much. */
const [ACROSS, BESIDE, APART, EDGE] = [142, 42, 88, 12];
/** The two columns lean in towards their ends, as parts of an oval this tall. Above and below stay free, for a face and a name. */
const OVAL = 230;
/** From the middle to the name at the least, and how much room it takes. */
const [LOW, UNDER] = [140, 64];
/** Milliseconds from one button to the next. */
const ONE_AFTER_ANOTHER = 10;

/** What there is to do with somebody or something, on both sides of it in the picture. The first choice is at the top left, as people read. */
export const Ring = ({ town, around: { kind, id }, name, note, problem, busy, choices }: { town: LiveTown; around: Held["around"]; name: string; note: string; problem?: string; busy: boolean; choices: readonly Choice[] }) => {
  const box = useRef<HTMLElement>(null);
  const onTheLeft = Math.ceil(choices.length / 2);
  const under = Math.max(LOW, (onTheLeft * APART) / 2);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const page = element.offsetParent!;
    /** Turning a phone changes how much room there is. */
    const sizes = new ResizeObserver(() => {
      const hasName = getComputedStyle(element.lastElementChild!).display !== "none";
      const across = Math.min(ACROSS, page.clientWidth / 2 - BESIDE - EDGE);
      element.style.setProperty("--across", `${across}px`);
      town.hold({ element, around: { kind, id }, half: { across: across + BESIDE, up: under + (hasName ? UNDER : 0) } });
    });
    sizes.observe(page);
    return () => { sizes.disconnect(); town.hold(undefined); };
  }, [town, kind, id, under]);
  const placeOf = (i: number): CSSProperties => {
    const [side, nth, all] = i < onTheLeft ? [-1, i, onTheLeft] : [1, i - onTheLeft, choices.length - onTheLeft];
    const top = (nth - (all - 1) / 2) * APART;
    return { left: `calc(var(--across) * ${side * Math.sqrt(1 - (top / OVAL) ** 2)})`, top, animationDelay: `${i * ONE_AFTER_ANOTHER}ms` };
  };
  return (
    <section ref={box} className="lv-ring" aria-label={`What to do: ${name}`}>
      {choices.map(({ key, label, picture, price, isMain, isSecret, onPress }, i) => (
        <button key={key} type="button" className={`lv-round${isMain ? " is-main" : ""}${isSecret ? " is-secret" : ""}`} style={placeOf(i)} disabled={busy} onClick={onPress}>
          {picture}<span>{label}</span>{price !== undefined && <i className="lv-price"><CoinIcon />{price}</i>}
        </button>
      ))}
      <div className="lv-ring__name" style={{ top: under + 4 }}><b>{name}</b><span role={problem ? "alert" : undefined}>{problem ?? note}</span></div>
    </section>
  );
};

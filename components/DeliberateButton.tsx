"use client";
import { useEffect, useRef, type ComponentProps, type MouseEvent } from "react";

const DOUBLE_CLICK_MS = 700;

/** For a question that appears where something was just pressed: the second half of a double-click there must not answer it. */
export const DeliberateButton = ({ onClick, ...rest }: Omit<ComponentProps<"button">, "type" | "onClick"> & { onClick: () => void }) => {
  const shownAt = useRef(Infinity);
  useEffect(() => { shownAt.current = performance.now(); }, []);
  /** `detail` counts the clicks made in one place, and is 0 for a key. A touch screen counts every tap as the first. */
  const press = ({ detail, timeStamp }: MouseEvent) => {
    const isSecondHalf = detail > 1 || (detail === 1 && timeStamp - shownAt.current < DOUBLE_CLICK_MS);
    if (!isSecondHalf) onClick();
  };
  return <button type="button" {...rest} onClick={press} />;
};

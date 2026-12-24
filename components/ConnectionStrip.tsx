"use client";
import { useConvexConnectionState } from "convex/react";
import { useEffect, useState, useSyncExternalStore } from "react";

/** Most gaps close by themselves before anybody notices. */
const WORTH_MENTIONING_MS = 3000;

const LostForLong = () => {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), WORTH_MENTIONING_MS);
    return () => clearTimeout(timer);
  }, []);
  return late && <span>Connection lost. Trying again.</span>;
};

const WhileDisconnected = () => {
  const { isWebSocketConnected } = useConvexConnectionState();
  return !isWebSocketConnected && <LostForLong />;
};

const never = () => () => {};
/** Requests wait for the connection to come back, so without this a pressed button would seem to do nothing. Only a browser may ask, because asking connects. */
export const ConnectionStrip = () => {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return <p className="ot-offline" role="status">{inBrowser && <WhileDisconnected />}</p>;
};

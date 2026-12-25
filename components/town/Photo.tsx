import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "./icons";
import type { Taken } from "./use-photo";
import "./race-and-photo.css";

/** What has just been taken, to be kept or sent. */
export const Photo = ({ photo: { file, address, name }, onAgain, onClose }: { readonly photo: Taken; readonly onAgain: () => void; readonly onClose: () => void }) => {
  const box = useRef<HTMLDialogElement>(null);
  const [problem, setProblem] = useState<string>();
  useEffect(() => { box.current?.showModal(); }, []);
  const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  const share = () => navigator.share({ files: [file] }).catch((error: unknown) => { if (!(error instanceof DOMException && error.name === "AbortError")) setProblem("This device would not share it. Save it instead."); });
  return (
    <dialog ref={box} className="lv-photo" aria-labelledby="lv-photo" onClose={onClose} onClick={({ target }) => { if (target === box.current) onClose(); }}>
      <div className="lv-card lv-photo__in">
      <div className="lv-head"><h2 id="lv-photo">Your photo</h2><button type="button" className="lv-ico" aria-label="Close" onClick={onClose}><CloseIcon /></button></div>
      {/* eslint-disable-next-line @next/next/no-img-element -- it only exists on this device */}
      <img src={address} width={1080} height={1350} alt={`${name} in Oddtown, looking pleased`} />
      {problem && <p className="lv-note" role="alert">{problem}</p>}
      <div className="lv-photo__do">
        <button type="button" className="lv-btn" onClick={onAgain}>Another one</button>
        <a className={`lv-btn${canShare ? "" : " is-pop"}`} href={address} download={file.name}>Save it</a>
        {canShare && <button type="button" className="lv-btn is-pop" onClick={() => void share()}>Send it</button>}
      </div>
      </div>
    </dialog>
  );
};

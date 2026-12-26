import { useEffect, useRef, useState } from "react";
import type { LiveTown } from "@/town/live/engine";
import { photoCard, type Signed } from "./photo-card";

type Subject = "self" | "statue";
export interface Taken { readonly file: File; readonly address: string; readonly name: string; readonly of: Subject }
const fileOf = (photo: Blob, name: string) => new File([photo], `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-in-oddtown.jpg`, { type: photo.type });
/** One photo at a time, kept only on this page. */
export const usePhoto = (town: LiveTown | null) => {
  const [taken, setTaken] = useState<Taken>();
  const [isPosing, setPosing] = useState(false);
  const last = useRef<string>(undefined);
  const forget = () => { if (last.current) URL.revokeObjectURL(last.current); last.current = undefined; };
  useEffect(() => forget, []);
  const close = () => { forget(); setTaken(undefined); };
  const take = (signed: Signed, of: Subject = "self") => {
    if (!town || isPosing) return;
    close();
    setPosing(true);
    void (of === "statue" ? town.photoOfStatue : town.photo)(photoCard(signed, (photo) => {
      setPosing(false);
      if (!photo) return;
      const file = fileOf(photo, signed.name);
      last.current = URL.createObjectURL(file);
      town.sound.play("found");
      setTaken({ file, address: last.current, name: signed.name, of });
    }));
  };
  return { taken, isPosing, take, close };
};

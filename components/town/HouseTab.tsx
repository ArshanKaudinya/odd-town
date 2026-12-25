import { useState, type ReactNode } from "react";
import { HOUSE_STYLES, LONGEST_SIGN, YARDS, type House, type HouseChange } from "@/town/src/house";
import { SIGNS } from "@/town/src/making";
import { Group, Options, Paints, Tabs, Typed } from "./Pickers";
import { HousePicture } from "./pictures";
import { plainName } from "./wording";

const PAINTED = { wall: "Walls", roof: "Roof", door: "Door", trim: "Trim" } as const;
const asIs = (sign: string) => sign;

/** `children` is where it stands, for those who can still choose. */
export const HouseTab = ({ house, onChange, children }: { house: House; onChange: (by: HouseChange) => void; children?: ReactNode }) => {
  const [part, setPart] = useState<keyof typeof PAINTED>("wall");
  return (
    <>
      <Group title="House" chosen={plainName(house.style)}><Options isBig options={HOUSE_STYLES} isOn={(one) => one === house.style} onPress={(style) => onChange({ style })} picture={(style) => <HousePicture house={{ ...house, style }} />} /></Group>
      <Group title="Paint"><Tabs tabs={PAINTED} value={part} onChoose={setPart} /><Paints key={part} value={house[part]} onChoose={(color) => onChange({ [part]: color })} /></Group>
      <Typed label="Sign over the door" value={house.sign} most={LONGEST_SIGN} ideas={SIGNS} nameOf={asIs} placeholder="No sign" onChange={(sign) => onChange({ sign: sign.toUpperCase() })} />
      <Group title="Yard" chosen={plainName(house.yard)}><Options isBig options={YARDS} isOn={(one) => one === house.yard} onPress={(yard) => onChange({ yard })} picture={(yard) => <HousePicture house={{ ...house, yard }} />} /></Group>
      {children}
    </>
  );
};

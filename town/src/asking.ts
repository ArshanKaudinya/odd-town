/** Finds what an idea plainly asks to be changed: "make Kevin's tie yellow", "paint the bank pink", "turn Gus into a frog". It only answers when the words leave no doubt. */
import { HOUSE_STYLES } from "./house.ts";
import { FACE_WEAR, GARMENTS, HAIR, HATS, PARTS, SPECIES, type Species } from "./look.ts";
import { hexFrom, nameOfHex, type Hex } from "./paint.ts";
import { list, record, type Loose } from "./reading.ts";
import type { Resident } from "./residents.ts";
import { LOTS } from "./street.ts";

export interface Asked { readonly step: Loose; /** Who changes, unless it is a house. */ readonly who?: string; /** The words that said so. */ readonly words: readonly string[]; readonly title: string; readonly told: string }

export const wordsOf = (text: string) => text.toLowerCase().replace(/['’]s\b/g, "").replace(/[^\p{L}\p{N}#\s-]/gu, " ").split(/[\s-]+/).filter(Boolean);
/** "Kevins tie" is his, too. */
const says = (words: readonly string[], name: string) => words.includes(name) || words.includes(`${name}s`);
export const isNamed = ({ id, name }: Pick<Resident, "id" | "name">, words: readonly string[]) => {
  const parts = wordsOf(name);
  return says(words, id) || says(words, parts.at(-1)!) || (parts[0]!.length > 3 && says(words, parts[0]!));
};
const placeOf = (one: Resident, words: readonly string[]) => words.findIndex((word) => isNamed(one, [word]));
const SELF = new Set(["i", "me", "my", "myself", "mine", "im"]);
export const isAboutOneself = (wish: string) => wordsOf(wish).some((word) => SELF.has(word));

type Target = { readonly kind: "garment" | "hat" | "face" | "hair" | "part" | "house-part"; readonly name: string };
const named = (kind: Target["kind"], names: readonly string[]) => names.filter((name) => name !== "none").map((name) => [name.replaceAll("-", " "), { kind, name }] as const);
const OTHER_WORDS: Readonly<Record<string, Target>> = {
  "shirt": { kind: "part", name: "top" }, "jumper": { kind: "part", name: "top" }, "sweater": { kind: "part", name: "top" }, "trousers": { kind: "part", name: "legs" }, "pants": { kind: "part", name: "legs" }, "jeans": { kind: "part", name: "legs" }, "fur": { kind: "part", name: "skin" }, "body": { kind: "part", name: "skin" }, "feathers": { kind: "part", name: "skin" }, "shoe": { kind: "part", name: "shoes" },
  "jacket": { kind: "garment", name: "coat" }, "cloak": { kind: "garment", name: "cape" }, "bowtie": { kind: "garment", name: "bow-tie" }, "necktie": { kind: "garment", name: "tie" }, "jumpsuit": { kind: "garment", name: "overalls" }, "backpacks": { kind: "garment", name: "backpack" }, "tophat": { kind: "hat", name: "top-hat" }, "shades": { kind: "face", name: "sunglasses" }, "mustache": { kind: "face", name: "moustache" },
  "roof": { kind: "house-part", name: "roof" }, "door": { kind: "house-part", name: "door" }, "walls": { kind: "house-part", name: "wall" }, "wall": { kind: "house-part", name: "wall" }, "house": { kind: "house-part", name: "wall" }, "home": { kind: "house-part", name: "wall" }, "shop": { kind: "house-part", name: "wall" },
};
/** The longest names come first, so that a bow tie is not a bow. */
const TARGETS: readonly (readonly [string, Target])[] = [
  ...named("garment", GARMENTS), ...named("hat", HATS), ...named("face", FACE_WEAR), ...named("part", PARTS.filter((part) => part !== "face" && part !== "belly")),
  ...HAIR.filter((hair) => ["mohawk", "afro", "ponytail", "bun", "braids", "pigtails"].includes(hair)).map((name) => [name, { kind: "hair", name }] as const), ...Object.entries(OTHER_WORDS),
].sort(([a], [b]) => b.split(" ").length - a.split(" ").length || b.length - a.length);
/** These words mean something else too often to stand for a hat or a hairdo on their own. */
const NEEDS_WEARING = new Set(["bow", "halo", "bucket", "mushroom", "horns", "party", "short", "long", "curly", "bun", "medal", "wings", "boots", "mask", "chef", "pirate", "wizard", "cowboy", "santa", "viking", "jester", "crown", "graduation"]);
const WEARS = /^(wear|wears|wearing|give|gives|gets|get|put|puts|on|has|have|with|dressed|dress|grows|grow)$/;
const REMOVES = /^(remove|removes|without|lose|loses|steal|steals|off)$/;
const RECOLOURS = /^(make|makes|turn|turns|paint|paints|painted|colour|color|colours|dye|dyes|change|changes|becomes|become|is|are|goes|go|should|be|into|to)$/;
const SPECIES_ASKED: Readonly<Record<string, Species>> = { ...Object.fromEntries(SPECIES.filter((one) => one !== "thing" && one !== "person").map((one) => [one, one])), human: "person", dragon: "dinosaur", kitten: "cat", puppy: "dog", bunny: "rabbit", chicken: "bird", duck: "bird", penguin: "bird", gorilla: "monkey" };

interface Found { readonly at: number; readonly length: number; readonly target: Target }
const targetsIn = (words: readonly string[]): Found[] => {
  const taken = new Set<number>();
  return TARGETS.flatMap(([name, target]): Found[] => {
    const parts = name.split(" ");
    const at = words.findIndex((_, i) => parts.every((part, k) => (words[i + k] === part || words[i + k] === `${part}s`) && !taken.has(i + k)));
    if (at < 0) return [];
    parts.forEach((_, k) => taken.add(at + k));
    return [{ at, length: parts.length, target }];
  }).sort((a, b) => a.at - b.at);
};
interface Paint { readonly at: number; readonly hex: Hex; readonly words: readonly string[] }
const VAGUE = new Set(["gold", "silver", "rose", "sand", "amber", "copper", "rust", "plum", "mint", "ginger", "lemon", "coral", "chocolate", "violet", "olive", "sage"]);
const colorsIn = (words: readonly string[]): Paint[] => words.flatMap((word, at): Paint[] => {
  const two = at + 1 < words.length ? `${word}-${words[at + 1]}` : "";
  const isTwo = /^(dark|light|neon|hot|sky|baby|royal)$/.test(word) && hexFrom(two);
  if (isTwo) return [{ at, hex: isTwo, words: [word, words[at + 1]!] }];
  if (at > 0 && /^(dark|light|neon|hot|sky|baby|royal)$/.test(words[at - 1]!)) return [];
  const hex = hexFrom(word);
  return hex ? [{ at, hex, words: [word] }] : [];
});

const clausesOf = (wish: string) => wish.split(/[,;.!?]|\band then\b|\bthen\b|\band\b|\bwhile\b|\bbut\b/i).map(wordsOf).filter(({ length }) => length);
const capital = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());
/** `by` is the resident whose person asks. */
export const askedFor = (wish: string, everybody: readonly Resident[], by?: string): Asked[] => {
  let before: Resident | undefined;
  return clausesOf(wish).flatMap((words): Asked[] => {
    const named = everybody.filter((one) => isNamed(one, words)).sort((a, b) => placeOf(a, words) - placeOf(b, words));
    const self = words.some((word) => SELF.has(word)) ? everybody.find(({ id }) => id === by) : undefined;
    const who = named[0] ?? self ?? before;
    before = who;
    const [colors, targets] = [colorsIn(words), targetsIn(words)];
    const does = (what: RegExp) => words.some((word) => what.test(word));
    const lot = LOTS.find(({ id, name }) => id !== "flat" && id !== "tower" && id !== "paper" && words.includes(id) || wordsOf(name).filter((word) => !["the", "house", "shop"].includes(word)).every((word) => words.includes(word)));
    const color = colors[0];
    const houseParts = targets.filter(({ target }) => target.kind === "house-part");
    /** In "my house with a red roof", it is the roof that is red. */
    const housePart = houseParts.find(({ at }) => color && at > color.at) ?? houseParts[0];
    if ((lot || (who && housePart)) && (color || does(/^(into|like)$/)) && !(who && targets.some(({ target }) => target.kind !== "house-part"))) {
      const style = HOUSE_STYLES.find((one) => words.includes(one) && does(/^(into|like)$/));
      const place = lot?.id ?? who!.id;
      const whose = lot?.name ?? `${who!.name}'s house`;
      if (!color && !style) return [];
      return [{ step: { kind: "paint", place, change: { ...(color && { [housePart?.target.name ?? "wall"]: color.hex }), ...(style && { style }) } }, words: [...(color?.words ?? []), ...(style ? [style] : []), housePart?.target.name ?? ""], title: "A lick of paint", told: `${whose} was never the same again${color ? ` once it was ${nameOfHex(color.hex)}` : ""}` }];
    }
    if (!who) return [];
    const wear = (change: Loose, used: readonly string[], told: string): Asked => ({ step: { kind: "wear", who: who.id, change }, who: who.id, words: used, title: capital(`${who.name} changes`).slice(0, 30), told: `${who.name} ${told}` });
    const worn = targets.filter(({ at, length, target }) => {
      if (target.kind === "house-part") return false;
      const word = words.slice(at, at + length).join(" ");
      return !NEEDS_WEARING.has(word.replace(/s$/, "")) && !NEEDS_WEARING.has(word) || does(WEARS) || words[at + length] === "hat";
    });
    const species = Object.entries(SPECIES_ASKED).find(([word]) => words.includes(word))?.[1];
    if (species && does(/^(turn|turns|turned|become|becomes|into|transform|transforms)$/) && !worn.length) return [wear({ species, ...(color && { paint: { skin: color.hex } }) }, words, `turned into a ${species}`)];
    if (worn.length && does(REMOVES)) {
      const off = worn.filter(({ target }) => target.kind === "garment").map(({ target }) => target.name);
      const bare = Object.fromEntries(worn.filter(({ target }) => target.kind === "hat" || target.kind === "face").map(({ target }) => [target.kind, "none"]));
      const isHat = worn.some(({ target }) => target.kind === "part" && target.name === "hat");
      return off.length || isHat || Object.keys(bare).length ? [wear({ off, ...bare, ...(isHat && { hat: "none" }) }, words, "took something off for good")] : [];
    }
    if (worn.length && (color || does(WEARS))) {
      /** Each colour belongs to the word right after it, or else to the last one before it. */
      const near = ({ at, length }: Found) => colors.find((one) => one.at < at && at - one.at <= one.words.length + 1) ?? colors.find((one) => one.at >= at + length) ?? (worn.length === 1 ? color : undefined);
      const changes = worn.flatMap((one): Loose[] => {
        const paint = near(one)?.hex;
        const { kind, name } = one.target;
        if (kind === "garment") return paint || does(WEARS) ? [{ on: [{ kind: name, ...(paint && { color: paint }) }] }] : [];
        if (kind === "part") return paint ? [{ paint: { [name]: paint } }] : [];
        return [{ [kind]: name, ...(paint && kind !== "hair" ? { paint: { [kind]: paint } } : paint ? { paint: { hair: paint } } : {}) }];
      });
      if (!changes.length) return [];
      const change = changes.reduce<Loose>((all, one) => ({ ...all, ...one, ...(all.on || one.on ? { on: [...list(all.on), ...list(one.on)] } : {}), ...(all.paint || one.paint ? { paint: { ...record(all.paint), ...record(one.paint) } } : {}) }), {});
      const [first] = worn;
      return [wear(change, [...colors.flatMap((one) => one.words), ...worn.flatMap(({ at, length }) => words.slice(at, at + length))], color ? `was suddenly seen with a ${nameOfHex(color.hex)} ${first!.target.name.replaceAll("-", " ").replace(/^top$/, "jumper")}` : `was suddenly seen with a ${first!.target.name.replaceAll("-", " ")}`)];
    }
    const others = words.filter((word) => !RECOLOURS.test(word) && !color?.words.includes(word) && !isNamed(who, [word]) && !SELF.has(word) && !["all", "completely", "bright", "character", "colour", "color", "the", "officer", "totally"].includes(word));
    /** "Turn Nell blue", and not "a blue boat hits Nell". */
    return color && !VAGUE.has(color.words[0]!) && does(RECOLOURS) && !others.length ? [wear({ paint: { skin: color.hex } }, color.words, `turned ${nameOfHex(color.hex)} from head to toe`)] : [];
  });
};

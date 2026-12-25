import { Bagel_Fat_One, Lilita_One, Onest } from "next/font/google";

const text = Onest({ subsets: ["latin"], variable: "--font-text" });
const display = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-display" });
/** What the signs and the people of the live town are written in. The town asks for it by its name. */
const town = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-town", preload: false });

export const fonts = `${text.variable} ${display.variable} ${town.variable}`;

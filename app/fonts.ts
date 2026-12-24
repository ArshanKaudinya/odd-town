import { Bagel_Fat_One, Onest } from "next/font/google";

const text = Onest({ subsets: ["latin"], variable: "--font-text" });
const display = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-display" });

export const fonts = `${text.variable} ${display.variable}`;

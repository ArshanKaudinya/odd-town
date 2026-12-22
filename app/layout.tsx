import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Onest } from "next/font/google";
import type { ReactNode } from "react";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { TopBar } from "@/components/TopBar";
import { PRODUCT } from "@/lib/product";
import "./globals.css";

const text = Onest({ subsets: ["latin"], variable: "--font-text" });
const display = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: `${PRODUCT.name}: ${PRODUCT.promise}`, template: `%s | ${PRODUCT.name}` },
  description: "Type an idea, choose a look, and get a narrated 1080p cartoon reel.",
};
export const viewport: Viewport = { themeColor: "#F5F1E8" };

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" className={`${text.variable} ${display.variable}`}>
    <body className="ot">
      <ConvexClientProvider>
        <TopBar />
        {children}
      </ConvexClientProvider>
    </body>
  </html>
);
export default RootLayout;

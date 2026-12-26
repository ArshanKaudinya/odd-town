import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ConnectionStrip } from "@/components/ConnectionStrip";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { TopBar } from "@/components/TopBar";
import { PRODUCT } from "@/lib/product";
import { fonts } from "./fonts";
import "./globals.css";

/** "./" is the address of whichever page is shown, without what comes after a question mark, so a friend's link counts as the front page. */
const THIS_PAGE = "./";

export const metadata: Metadata = {
  metadataBase: new URL(PRODUCT.address),
  title: { default: `${PRODUCT.name}: ${PRODUCT.kind}`, template: `%s | ${PRODUCT.name}` },
  description: PRODUCT.description,
  alternates: { canonical: THIS_PAGE },
  openGraph: { type: "website", siteName: PRODUCT.name, locale: "en_US", url: THIS_PAGE },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#F5F1E8" };

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" className={fonts}>
    <body className="ot">
      <ConvexClientProvider>
        <ConnectionStrip />
        <TopBar />
        {children}
      </ConvexClientProvider>
    </body>
  </html>
);
export default RootLayout;

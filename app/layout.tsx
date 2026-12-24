import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ConnectionStrip } from "@/components/ConnectionStrip";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { FinishNotices } from "@/components/FinishNotices";
import { Optional } from "@/components/Optional";
import { TopBar } from "@/components/TopBar";
import { PRODUCT } from "@/lib/product";
import { fonts } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(PRODUCT.address),
  title: { default: `${PRODUCT.name}: ${PRODUCT.promise}`, template: `%s | ${PRODUCT.name}` },
  description: PRODUCT.description,
  openGraph: { type: "website", siteName: PRODUCT.name },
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
        <Optional><FinishNotices /></Optional>
      </ConvexClientProvider>
    </body>
  </html>
);
export default RootLayout;

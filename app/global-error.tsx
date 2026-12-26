"use client";
import { Broken } from "@/components/Broken";
import { PRODUCT } from "@/lib/product";
import { fonts } from "./fonts";
import "./globals.css";

/** For when the frame around every page breaks. It replaces that frame, so it brings its own. */
const GlobalError = ({ error, retry }: { error: Error; retry: () => void }) => (
  <html lang="en" className={fonts}>
    <body className="ot">
      <title>{PRODUCT.name}</title>
      <Broken error={error} retry={retry} />
    </body>
  </html>
);
export default GlobalError;

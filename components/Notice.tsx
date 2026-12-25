import Image from "next/image";
import type { ReactNode } from "react";

/** A page with one thing to say and one thing to do next. The town's policeman looks into it. */
export const Notice = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="ot-wrap ot-lost">
    <Image src="/posters/stoop-hero.avif" width={900} height={1125} alt="" unoptimized />
    <div>
      <h1 tabIndex={-1}>{title}</h1>
      {children}
    </div>
  </main>
);

"use client";
import { catchError } from "next/error";
import type { ReactNode } from "react";

/** Something the page can do without. If it breaks, everything around it stays, with `instead` in its place. */
export const Optional = catchError(({ instead }: { instead?: ReactNode }) => instead ?? null);

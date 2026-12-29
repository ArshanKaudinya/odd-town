import { NextResponse, type NextRequest } from "next/server";

export const isFromHere = ({ headers }: NextRequest) => {
  const origin = headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === headers.get("host");
};

export const townAnswer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

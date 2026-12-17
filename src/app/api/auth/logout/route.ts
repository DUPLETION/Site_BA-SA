import { NextResponse } from "next/server";
import { SESSION_COOKIE, isSingleUserMode } from "@/lib/auth";

export async function POST(request: Request) {
  // In single-user mode there is no real session; just go to dashboard.
  const redirectTo = isSingleUserMode() ? "/dashboard" : "/login";
  const url = new URL(redirectTo, request.url);
  const res = NextResponse.redirect(url);
  res.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

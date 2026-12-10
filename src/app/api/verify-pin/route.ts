import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionSecret,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS
} from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const pin = typeof body === "object" && body !== null && "pin" in body
    ? (body as { pin?: unknown }).pin
    : undefined;

  if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) {
    return NextResponse.json({ error: "Masukkan kode 6 digit." }, { status: 400 });
  }

  const expectedPin = process.env.SECRET_PIN;
  const sessionSecret = getSessionSecret();
  if (!expectedPin || !/^\d{6}$/.test(expectedPin) || !sessionSecret) {
    return NextResponse.json({ error: "Konfigurasi SECRET_PIN atau SESSION_SECRET belum benar." }, { status: 500 });
  }

  const valid = timingSafeEqual(Buffer.from(pin), Buffer.from(expectedPin));
  if (!valid) {
    const response = NextResponse.json({ valid: false, error: "PIN tidak valid." }, {
      status: 401,
      headers: { "Cache-Control": "no-store" }
    });
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const response = NextResponse.json({
    valid: true,
    session: { expiresAt: new Date(expiresAt * 1000).toISOString() }
  }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE_NAME, createSessionToken(sessionSecret, expiresAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    expires: new Date(expiresAt * 1000)
  });
  return response;
}

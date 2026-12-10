import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import birthdayContent from "@/data/birthday-data.json";
import { getSessionSecret, isValidSessionToken, SESSION_COOKIE_NAME } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const secret = getSessionSecret();
  if (!secret) {
    return NextResponse.json({ error: "Konfigurasi SESSION_SECRET belum tersedia atau terlalu pendek." }, { status: 500 });
  }

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionToken(token, secret)) {
    return NextResponse.json({ error: "Sesi tidak valid atau sudah berakhir. Masukkan PIN kembali." }, {
      status: 401,
      headers: { "Cache-Control": "no-store" }
    });
  }

  return NextResponse.json(birthdayContent, { headers: { "Cache-Control": "no-store" } });
}

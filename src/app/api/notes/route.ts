import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { addNote, readNotes } from "@/lib/notes-store";
import { getSessionSecret, isValidSessionToken, SESSION_COOKIE_NAME } from "@/lib/session";

export const dynamic = "force-dynamic";

async function authorize() {
  const secret = getSessionSecret();
  if (!secret) {
    return NextResponse.json({ error: "Konfigurasi SESSION_SECRET belum tersedia atau terlalu pendek." }, { status: 500 });
  }

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionToken(token, secret)) {
    return NextResponse.json({ error: "Sesi tidak valid atau sudah berakhir." }, {
      status: 401,
      headers: { "Cache-Control": "no-store" }
    });
  }

  return null;
}

export async function GET() {
  const authError = await authorize();
  if (authError) return authError;

  try {
    return NextResponse.json({ notes: await readNotes() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not read birthday notes.", error);
    return NextResponse.json({ error: "Catatan belum dapat dibaca." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await authorize();
  if (authError) return authError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body harus berupa JSON yang valid." }, { status: 400 });
  }

  const note = typeof body === "object" && body !== null && "note" in body ? body.note : undefined;
  if (typeof note !== "string" || note.trim().length < 3 || note.trim().length > 240) {
    return NextResponse.json({ error: "Catatan harus berisi 3 sampai 240 karakter." }, { status: 400 });
  }

  try {
    const created = await addNote(note.trim());
    return NextResponse.json({ note: created }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not save birthday note.", error);
    return NextResponse.json({ error: "Catatan belum dapat disimpan." }, { status: 500 });
  }
}

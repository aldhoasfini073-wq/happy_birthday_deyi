import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE_NAME = "birthday_session";
export const SESSION_TTL_SECONDS = 10 * 60;

export function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  return secret && Buffer.byteLength(secret) >= 32 ? secret : null;
}

export function createSessionToken(secret: string, expiresAt: number) {
  const payload = Buffer.from(JSON.stringify({ expiresAt })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function isValidSessionToken(token: string | undefined, secret: string, now = Date.now()) {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  const expectedSignature = createHmac("sha256", secret).update(payload).digest();
  let actualSignature: Buffer;

  try {
    actualSignature = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }

  if (actualSignature.length !== expectedSignature.length || !timingSafeEqual(actualSignature, expectedSignature)) {
    return false;
  }

  try {
    const data: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof data === "object"
      && data !== null
      && "expiresAt" in data
      && typeof data.expiresAt === "number"
      && Number.isFinite(data.expiresAt)
      && data.expiresAt > Math.floor(now / 1000);
  } catch {
    return false;
  }
}

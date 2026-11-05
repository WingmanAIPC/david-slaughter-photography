import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "ds_admin";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set (16+ chars)");
    return "dev-only-session-secret-change-me";
  }
  return s;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** The admin's sign-in email. Not a secret (it's David's public contact email); ADMIN_EMAIL overrides it. */
export const adminEmail = () => (process.env.ADMIN_EMAIL || "davidslaughternet@live.com").trim().toLowerCase();

/** Email (any capitalization) plus ADMIN_PASSWORD. Both are always checked, so a wrong email takes as long as a wrong password. */
export function checkLogin(email: string, password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const emailOk = safeEqual(sign(email.trim().toLowerCase()), sign(adminEmail()));
  const passwordOk = safeEqual(sign(password), sign(expected));
  return emailOk && passwordOk;
}

export async function startSession() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${exp}.${sign(String(exp))}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || !safeEqual(sig, sign(exp))) return false;
  return Number(exp) > Date.now() / 1000;
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

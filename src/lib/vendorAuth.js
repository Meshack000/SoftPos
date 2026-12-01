import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { getSession, getSessionVendor } from "@/lib/store";
import { isEasyPin as credentialEasyPin } from "@/lib/credentials";

// A readable, unguessable vendor code, like kumasi-mart-7f3a
export function makeSlug(name) {
  const base =
    String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "vendor";
  return `${base}-${randomBytes(2).toString("hex")}`;
}

export function validSlug(slug) {
  return /^[a-z0-9-]{3,60}$/.test(String(slug || ""));
}

// A 6-digit PIN the vendor uses to sign in.
export function makePin() {
  return String(randomInt(100000, 1000000));
}

export function hashPin(pin) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(pin), salt, 32).toString("hex");
  return { salt, hash };
}

export function checkPin(pin, salt, hash) {
  const test = scryptSync(String(pin), salt, 32);
  const real = Buffer.from(hash, "hex");
  return test.length === real.length && timingSafeEqual(test, real);
}

// Reads the vendor session token from the request headers.
export async function authVendor(request) {
  const session = await authSession(request);
  return session?.vendor || null;
}

export async function authSession(request) {
  const token = request.headers.get("x-vendor-token");
  if (!token) return null;
  return await getSession(token);
}

export async function authManager(request) {
  const session = await authSession(request);
  if (!session || session.role !== "manager") return null;
  return { vendor: session.vendor };
}

export function deny(session) {
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  return NextResponse.json({ error: "Manager access only." }, { status: 403 });
}

export function isEasyCode(value) {
  const code = String(value || "");
  if (!/^\d{6}$/.test(code)) return false;
  if (/^(\d)\1{5}$/.test(code)) return true;
  if (code === "123456" || code === "654321" || code === "012345") return true;
  if (/^00000[0-9]$/.test(code)) return true;
  return false;
}

export function lockMessage(untilMs) {
  const minutes = Math.max(1, Math.ceil((untilMs - Date.now()) / 60000));
  return `Too many wrong attempts. Try again in ${minutes} minutes.`;
}

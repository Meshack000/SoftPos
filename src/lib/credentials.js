import { randomInt } from "crypto";

export function normalizeUsername(username) {
  return String(username || "").trim().toLowerCase();
}

export function validateUsername(username) {
  const u = normalizeUsername(username);
  if (u.length < 3 || u.length > 20) return "Username must be 3 to 20 characters.";
  if (!/^[a-z0-9._]+$/.test(u)) return "Username can only contain letters, numbers, dots and underscores.";
  if (!/^[a-z0-9]/.test(u) || !/[a-z0-9]$/.test(u)) return "Username must start and end with a letter or digit.";
  if (["admin", "administrator", "support", "help", "softpos", "staff", "manager", "root", "owner", "system", "api", "www"].includes(u)) {
    return "That username is reserved.";
  }
  return null;
}

export function validatePassword(password, username) {
  const pw = String(password || "");
  const u = normalizeUsername(username);
  if (pw.length < 8 || pw.length > 64) return "Password must be 8 to 64 characters.";
  if (pw === u) return "Password cannot be your username.";
  if (["password", "12345678", "123456789", "qwertyui", "password1", "11111111"].includes(pw.toLowerCase())) {
    return "That password is too easy to guess.";
  }
  return null;
}

export function validPin4(pin) {
  return /^\d{4}$/.test(String(pin || ""));
}

export function isEasyPin(pin) {
  const p = String(pin || "");
  if (!validPin4(p)) return false;
  if (/^(\d)\1{3}$/.test(p)) return true;
  return ["0123", "1234", "3210", "4321", "1212", "2121", "1122", "2580"].includes(p);
}

export function generateTempPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < 10; i++) result += chars[randomInt(chars.length)];
  return result;
}

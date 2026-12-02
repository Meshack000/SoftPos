import { normalizePhone } from "@/lib/phone";

function maskPhone(phone) {
  const value = String(phone || "");
  return value.length >= 7 ? `${value.slice(0, 3)}****${value.slice(-3)}` : value;
}

export function normalizeEmail(input) {
  const value = String(input || "").trim();
  if (
    value.length <= 120 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
  ) {
    return value.toLowerCase();
  }
  return null;
}

export function normalizeContact(input) {
  const value = String(input || "").trim();
  const email = normalizeEmail(value);
  if (email) return { type: "email", value: email };

  const phone = normalizePhone(value);
  if (phone) return { type: "phone", value: phone };
  return null;
}

// Reads both recovery contacts. Newer rows store both as JSON with type "both";
// older rows keep a single email or phone in recovery_contact.
export function parseRecovery(type, contact) {
  const result = { email: "", phone: "" };
  const raw = String(contact || "").trim();
  if (!raw) return result;

  if (type === "both" || raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      result.email = normalizeEmail(parsed?.email) || "";
      result.phone = normalizePhone(parsed?.phone) || "";
      return result;
    } catch {
      // Fall through to the legacy single-contact format.
    }
  }

  if (type === "email") {
    result.email = normalizeEmail(raw) || "";
  } else if (type === "phone") {
    result.phone = normalizePhone(raw) || "";
  }
  return result;
}

export function serializeRecovery({ email, phone } = {}) {
  const cleanEmail = normalizeEmail(email) || "";
  const cleanPhone = normalizePhone(phone) || "";

  if (cleanEmail && cleanPhone) {
    return {
      type: "both",
      contact: JSON.stringify({ email: cleanEmail, phone: cleanPhone }),
    };
  }
  if (cleanEmail) return { type: "email", contact: cleanEmail };
  if (cleanPhone) return { type: "phone", contact: cleanPhone };
  return { type: null, contact: null };
}

export function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!local || !domain) return "";
  return `${local.charAt(0)}***@${domain}`;
}

export function maskContact(type, value) {
  const parsed = parseRecovery(type, value);
  if (parsed.email) return maskEmail(parsed.email);
  if (parsed.phone) return maskPhone(parsed.phone);
  return "";
}

export function maskRecovery(parsed) {
  return {
    email: parsed?.email ? maskEmail(parsed.email) : "",
    phone: parsed?.phone ? maskPhone(parsed.phone) : "",
  };
}

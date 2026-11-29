import { maskPhone } from "@/lib/store";
import { normalizePhone } from "@/lib/phone";

export function normalizeContact(input) {
  const value = String(input || "").trim();
  if (
    value.length <= 120 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
  ) {
    return { type: "email", value: value.toLowerCase() };
  }

  const phone = normalizePhone(value);
  if (phone) return { type: "phone", value: phone };
  return null;
}

export function maskContact(type, value) {
  if (type === "email") {
    const [local, domain] = value.split("@");
    return `${local.charAt(0)}***@${domain}`;
  }
  if (type === "phone") return maskPhone(value);
  return "";
}

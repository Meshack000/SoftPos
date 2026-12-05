// Server only. Never import this file into a "use client" component,
// because it reads the secret key.
import crypto from "crypto";

const BASE = "https://api.paystack.co";

// Paystack's codes for the mobile money networks.
const PAYOUT_CODES = { mtn: "MTN", vod: "VOD", atl: "ATL" };

function authHeaders() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error(
      "PAYSTACK_SECRET_KEY is missing. Add it to .env.local and restart the server."
    );
  }
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

// True while the app runs on a Paystack test key. Test mode can charge without
// a payout account, which lets the whole payment flow be tested end to end.
export function isTestMode() {
  return (process.env.PAYSTACK_SECRET_KEY || "").startsWith("sk_test_");
}

export function createPaymentReference() {
  const prefix = isTestMode() ? "sp-test-" : "sp-";
  return `${prefix}${crypto.randomUUID().replace(/-/g, "")}`;
}

// The share of each payment that the platform keeps. 0 means the vendor keeps it all.
export function platformFeePercent() {
  const value = Number(process.env.PLATFORM_FEE_PERCENT);
  if (!Number.isFinite(value) || value < 0 || value > 100) return 0;
  return value;
}

// Creates a Paystack subaccount so a vendor's share is paid to their MoMo number.
export async function createSubaccount({ businessName, phone, network }) {
  const code = PAYOUT_CODES[network];
  if (!code) return { ok: false, message: "Unsupported network for payouts." };

  const res = await fetch(`${BASE}/subaccount`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      business_name: businessName,
      settlement_bank: code,
      account_number: phone,
      percentage_charge: platformFeePercent(),
    }),
  });
  const json = await res.json().catch(() => ({}));
  return {
    ok: res.ok && json.status === true,
    message: json.message,
    code: json.data?.subaccount_code,
    accountName: json.data?.account_name || "",
  };
}

export async function updateSubaccount({ code, phone, network }) {
  const res = await fetch(`${BASE}/subaccount/${code}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({
      settlement_bank: PAYOUT_CODES[network],
      account_number: phone,
    }),
  });
  const json = await res.json().catch(() => ({}));
  return {
    ok: res.ok && json.status === true,
    message: json.message,
    accountName: json.data?.account_name || "",
  };
}

// Asks Paystack to send a MoMo prompt to the customer's phone.
// amount is in cedis. Paystack wants pesewas, so we multiply by 100.
export async function chargeMobileMoney({
  reference,
  amount,
  phone,
  network,
  email,
  subaccount,
}) {
  // Paystack's Ghana mobile money charge sends the approval prompt to the
  // customer's phone by itself. Do not add a `ussd` object here: that channel
  // is Nigeria-only and makes the charge fail when combined with mobile_money.
  const payload = {
    email,
    amount: Math.round(amount * 100),
    currency: "GHS",
    reference,
    mobile_money: { phone, provider: network },
  };

  if (subaccount && subaccount !== "pending") {
    payload.subaccount = subaccount;
    payload.bearer =
      process.env.PAYSTACK_FEE_BEARER === "subaccount" ? "subaccount" : "account";
  }

  const res = await fetch(`${BASE}/charge`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  return {
    ok: res.ok && json.status === true,
    httpStatus: res.status,
    apiStatus: typeof json.status === "boolean" ? json.status : null,
    message: json.message,
    failureReason:
      typeof json.data?.gateway_response === "string"
        ? json.data.gateway_response
        : typeof json.data?.message === "string"
          ? json.data.message
          : null,
    data: json.data,
  };
}

// Looks up the name registered to a Ghana mobile money number.
// Paystack resolves mobile money with the same endpoint as bank accounts,
// using MTN / VOD / ATL as the bank code.
export async function resolveMobileMoneyName({ phone, network }) {
  const bankCode = PAYOUT_CODES[network];
  if (!bankCode) return { ok: false, message: "Unsupported network.", accountName: "" };

  const url =
    `${BASE}/bank/resolve?account_number=${encodeURIComponent(phone)}` +
    `&bank_code=${encodeURIComponent(bankCode)}`;

  try {
    const res = await fetch(url, {
      headers: authHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const json = await res.json().catch(() => ({}));

    return {
      ok: res.ok && json.status === true,
      message: json.message,
      accountName: json.data?.account_name || "",
    };
  } catch (err) {
    const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
    return {
      ok: false,
      message: timedOut ? "Name lookup timed out." : "Could not reach Paystack.",
      accountName: "",
    };
  }
}

// Asks Paystack for the final status of a payment.
export async function verifyTransaction(reference) {
  const res = await fetch(
    `${BASE}/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: authHeaders(), cache: "no-store" }
  );
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok && json.status === true, message: json.message, data: json.data };
}

// Status right after the charge is created.
export function mapChargeStatus(status) {
  if (status === "success") return "success";
  if (status === "failed") return "failed";
  if (["pay_offline", "pending", "ongoing"].includes(status)) return "pending";
  return "unsupported"; // e.g. send_otp: an extra step we haven't built yet
}

// Status when we verify later.
export function mapVerifyStatus(status) {
  if (status === "success") return "success";
  if (["failed", "abandoned", "reversed"].includes(status)) return "failed";
  return "pending";
}

// Checks that a webhook really came from Paystack.
export function validSignature(rawBody, signature) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !signature) return false;
  const expected = crypto.createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

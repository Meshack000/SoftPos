// Database layer (Supabase). Server only.
// Every function here is async, so always call it with await.
import { createHash, randomBytes, randomUUID } from "crypto";
import { db } from "@/lib/db";
import { normalizeContact, parseRecovery } from "@/lib/contact";

const REQUEST_TTL_MS = 5 * 60 * 1000;
export const SESSION_MS = 2 * 60 * 60 * 1000;

function check(error) {
  if (error) {
    if (error.code === "23505") throw new Error("USERNAME_TAKEN");
    throw new Error(`Database error: ${error.message}`);
  }
}

export function maskPhone(phone) {
  return `${phone.slice(0, 3)}****${phone.slice(-3)}`;
}

// Row mappers: the database uses snake_case, the rest of the app uses camelCase.

function toVendor(row) {
  if (!row) return null;
  const recovery = parseRecovery(row.recovery_type, row.recovery_contact);
  return {
    slug: row.slug,
    name: row.name,
    logo: row.logo || "",
    username: row.username || "",
    plan: row.plan || "free",
    hasManager: !!row.manager_hash,
    managerSalt: row.manager_salt,
    managerHash: row.manager_hash,
    pinSalt: row.pin_salt,
    pinHash: row.pin_hash,
    pinMustChange: row.pin_must_change !== false,
    pinLockedUntil: row.pin_locked_until ? new Date(row.pin_locked_until).getTime() : 0,
    managerLockedUntil: row.manager_locked_until ? new Date(row.manager_locked_until).getTime() : 0,
    recoveryType: row.recovery_type || "",
    recoveryContact: row.recovery_contact || "",
    recoveryEmail: recovery.email,
    recoveryPhone: recovery.phone,
    payoutPhone: row.payout_phone,
    payoutNetwork: row.payout_network,
    subaccountCode: row.subaccount_code,
    currentRequestId: row.current_request_id,
    createdAt: new Date(row.created_at).getTime(),
  };
}

function toRequest(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    amount: Number(row.amount),
    status: row.status,
    reference: row.reference,
    maskedPhone: row.masked_phone || "",
    message: row.message || "",
    createdAt: new Date(row.created_at).getTime(),
    expiresAt: new Date(row.expires_at).getTime(),
  };
}

function toPaymentObj(row) {
  if (!row) return null;
  return {
    reference: row.reference,
    requestId: row.request_id,
    slug: row.slug,
    vendorName: row.vendor_name,
    phone: row.phone,
    network: row.network,
    amount: Number(row.amount),
    status: row.status,
    testMode: String(row.reference || "").startsWith("sp-test-"),
    message: row.message || "",
    createdAt: new Date(row.created_at).getTime(),
    paidAt: row.paid_at ? new Date(row.paid_at).getTime() : null,
  };
}

// Vendors

export async function saveVendor(vendor) {
  const { data, error } = await db()
    .from("vendors")
    .insert({
      slug: vendor.slug,
      name: vendor.name,
      username: vendor.username || null,
      pin_salt: vendor.pinSalt,
      pin_hash: vendor.pinHash,
      pin_must_change: true,
      manager_salt: vendor.managerSalt,
      manager_hash: vendor.managerHash,
      payout_phone: vendor.payoutPhone,
      payout_network: vendor.payoutNetwork,
      recovery_type: vendor.recoveryType || null,
      recovery_contact: vendor.recoveryContact || null,
      subaccount_code: vendor.subaccountCode,
      current_request_id: null,
    })
    .select()
    .single();
  check(error);
  return toVendor(data);
}

export async function createSession(slug) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const { error } = await db()
    .from("vendor_sessions")
    .insert({
      token_hash: createHash("sha256").update(token).digest("hex"),
      slug,
      role: "staff",
      created_at: new Date(now).toISOString(),
      expires_at: new Date(now + SESSION_MS).toISOString(),
    });
  check(error);
  return token;
}

export async function getSessionVendor(token) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data: session, error } = await db()
    .from("vendor_sessions")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  check(error);
  if (!session) return null;

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    const { error: deleteError } = await db()
      .from("vendor_sessions")
      .delete()
      .eq("token_hash", tokenHash);
    check(deleteError);
    return null;
  }

  const { error: updateError } = await db()
    .from("vendor_sessions")
    .update({ expires_at: new Date(Date.now() + SESSION_MS).toISOString() })
    .eq("token_hash", tokenHash);
  check(updateError);
  return await getVendor(session.slug);
}

export async function getSession(token) {
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data: session, error } = await db()
    .from("vendor_sessions")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  check(error);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    const { error: deleteError } = await db()
      .from("vendor_sessions")
      .delete()
      .eq("token_hash", tokenHash);
    check(deleteError);
    return null;
  }
  const { error: updateError } = await db()
    .from("vendor_sessions")
    .update({ expires_at: new Date(Date.now() + SESSION_MS).toISOString() })
    .eq("token_hash", tokenHash);
  check(updateError);
  const vendor = await getVendor(session.slug);
  return vendor ? { vendor, role: session.role === "manager" ? "manager" : "staff" } : null;
}

export async function setSessionRole(token, role) {
  if (role !== "staff" && role !== "manager") throw new Error("Invalid session role.");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await db()
    .from("vendor_sessions")
    .update({ role })
    .eq("token_hash", tokenHash);
  check(error);
}

export async function deleteOtherSessions(slug, token) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await db()
    .from("vendor_sessions")
    .delete()
    .eq("slug", slug)
    .neq("token_hash", tokenHash);
  check(error);
}

export async function deleteSession(token) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await db()
    .from("vendor_sessions")
    .delete()
    .eq("token_hash", tokenHash);
  check(error);
}

export async function updateVendorPin(slug, { pinSalt, pinHash, mustChange }) {
  const update = { pin_salt: pinSalt, pin_hash: pinHash };
  if (mustChange !== undefined) update.pin_must_change = mustChange;
  const { data, error } = await db()
    .from("vendors")
    .update(update)
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function updateManagerCode(slug, { salt, hash, mustChange }) {
  const update = { manager_salt: salt, manager_hash: hash };
  if (mustChange !== undefined) update.pin_must_change = mustChange;
  const { data, error } = await db()
    .from("vendors")
    .update(update)
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function registerFailure(slug, kind) {
  if (kind !== "pin" && kind !== "manager") throw new Error("Invalid failure kind.");
  const vendor = await getVendor(slug);
  if (!vendor) return null;
  const { data: row, error: readError } = await db()
    .from("vendors")
    .select(kind === "pin" ? "pin_fail_count" : "manager_fail_count")
    .eq("slug", slug)
    .maybeSingle();
  check(readError);
  const countKey = kind === "pin" ? "pin_fail_count" : "manager_fail_count";
  const lockKey = kind === "pin" ? "pin_locked_until" : "manager_locked_until";
  const count = (row?.[countKey] || 0) + 1;
  const update = {};
  if (count >= 5) {
    update[countKey] = 0;
    update[lockKey] = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  } else {
    update[countKey] = count;
  }
  const { error } = await db().from("vendors").update(update).eq("slug", slug);
  check(error);
  return await getVendor(slug);
}

export async function clearFailures(slug, kind) {
  if (kind !== "pin" && kind !== "manager") throw new Error("Invalid failure kind.");
  const update =
    kind === "pin"
      ? { pin_fail_count: 0, pin_locked_until: null }
      : { manager_fail_count: 0, manager_locked_until: null };
  const { error } = await db().from("vendors").update(update).eq("slug", slug);
  check(error);
}

export async function deleteSessionsForVendor(slug) {
  const { error } = await db()
    .from("vendor_sessions")
    .delete()
    .eq("slug", slug);
  check(error);
}

export async function createResetRequest(slug) {
  const { data: existing, error: existingError } = await db()
    .from("pin_reset_requests")
    .select("*")
    .eq("slug", slug)
    .eq("status", "pending")
    .maybeSingle();
  check(existingError);
  if (existing) return existing;

  const { data, error } = await db()
    .from("pin_reset_requests")
    .insert({
      id: `pr_${randomUUID().replace(/-/g, "")}`,
      slug,
      status: "pending",
      created_at: new Date().toISOString(),
    })
    .select()
    .single();
  check(error);
  return data;
}

export async function listPendingResets() {
  const { data: requests, error: requestError } = await db()
    .from("pin_reset_requests")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  check(requestError);
  if (!requests.length) return [];

  const slugs = [...new Set(requests.map((request) => request.slug))];
  const { data: vendors, error: vendorError } = await db()
    .from("vendors")
    .select("slug, name, username, recovery_type, recovery_contact")
    .in("slug", slugs);
  check(vendorError);
  const vendorsBySlug = new Map(vendors.map((vendor) => [vendor.slug, vendor]));

  return requests.map((request) => {
    const vendor = vendorsBySlug.get(request.slug);
    const recovery = parseRecovery(vendor?.recovery_type, vendor?.recovery_contact);
    return {
      id: request.id,
      slug: request.slug,
      name: vendor?.name || "",
      username: vendor?.username || "",
      recoveryType: vendor?.recovery_type || "",
      recoveryContact: vendor?.recovery_contact || "",
      recoveryEmail: recovery.email,
      recoveryPhone: recovery.phone,
      createdAt: new Date(request.created_at).getTime(),
    };
  });
}

export async function getResetRequest(id) {
  const { data, error } = await db()
    .from("pin_reset_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  check(error);
  return data;
}

export async function completeReset(id) {
  const { data, error } = await db()
    .from("pin_reset_requests")
    .update({ status: "done" })
    .eq("id", id)
    .select()
    .maybeSingle();
  check(error);
  return data;
}

export async function setRecovery(slug, { type, contact }) {
  const { data, error } = await db()
    .from("vendors")
    .update({
      recovery_type: type,
      recovery_contact: contact,
    })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function getVendor(slug) {
  const { data, error } = await db()
    .from("vendors")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function getVendorByUsername(username) {
  const { data, error } = await db()
    .from("vendors")
    .select("*")
    .eq("username", String(username || "").trim().toLowerCase())
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function getVendorByLogin(identifier) {
  const value = String(identifier || "").trim().toLowerCase();
  let vendor = await getVendorByUsername(value);
  if (vendor) return vendor;

  if (/^[a-z0-9-]{3,60}$/.test(value)) {
    const { data, error } = await db()
      .from("vendors")
      .select("*")
      .eq("slug", value)
      .is("username", null)
      .maybeSingle();
    check(error);
    vendor = toVendor(data);
    if (vendor) return vendor;
  }

  // Recovery email or phone can also be used as the login identifier.
  const contact = normalizeContact(value);
  if (!contact) return null;

  const { data, error } = await db()
    .from("vendors")
    .select("*")
    .like("recovery_contact", `%${contact.value}%`)
    .limit(20);
  check(error);

  const matches = (data || [])
    .map(toVendor)
    .filter((item) =>
      contact.type === "email"
        ? item.recoveryEmail === contact.value
        : item.recoveryPhone === contact.value
    );
  return matches.length === 1 ? matches[0] : null;
}

export async function updateVendorPassword(slug, { salt, hash }) {
  const { data, error } = await db()
    .from("vendors")
    .update({ pin_salt: salt, pin_hash: hash, pin_must_change: false })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function setManagerAccess(slug, { managerSalt, managerHash, passwordSalt, passwordHash, username }) {
  const update = {
    manager_salt: managerSalt,
    manager_hash: managerHash,
    pin_salt: passwordSalt,
    pin_hash: passwordHash,
    pin_must_change: false,
  };
  if (username) update.username = String(username).trim().toLowerCase();
  const { data, error } = await db()
    .from("vendors")
    .update(update)
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function clearManager(slug) {
  const { error } = await db()
    .from("vendors")
    .update({ manager_salt: null, manager_hash: null })
    .eq("slug", slug);
  check(error);
}

export async function updateVendorName(slug, name) {
  const { data, error } = await db()
    .from("vendors")
    .update({ name })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function updateVendorUsername(slug, username) {
  const { data, error } = await db()
    .from("vendors")
    .update({ username: String(username).trim().toLowerCase() })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function recordNameChange(slug, kind, oldValue, newValue) {
  const { error } = await db().from("name_changes").insert({
    id: `nc_${randomUUID().replace(/-/g, "")}`,
    slug,
    kind,
    old_value: oldValue,
    new_value: newValue,
    created_at: new Date().toISOString(),
  });
  check(error);
}

export async function getNameChangeStatus(slug, kind) {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db()
    .from("name_changes")
    .select("created_at")
    .eq("slug", slug)
    .eq("kind", kind)
    .gte("created_at", cutoff)
    .order("created_at", { ascending: true });
  check(error);
  const rows = data || [];
  const used = rows.length;
  const remaining = Math.max(0, 2 - used);
  const nextAt = remaining === 0
    ? new Date(rows[used - 2].created_at).getTime() + 30 * 24 * 60 * 60 * 1000
    : null;
  return { limit: 2, used, remaining, nextAt };
}

export async function savePasskey({ credentialId, slug, publicKey, counter, transports }) {
  await deletePasskeysForVendor(slug);
  const { error } = await db().from("passkeys").insert({
    credential_id: credentialId,
    slug,
    public_key: publicKey,
    counter,
    transports: JSON.stringify(transports || []),
    created_at: new Date().toISOString(),
  });
  check(error);
}

export async function getPasskey(credentialId) {
  const { data, error } = await db()
    .from("passkeys")
    .select("*")
    .eq("credential_id", credentialId)
    .maybeSingle();
  check(error);
  if (!data) return null;
  let transports = [];
  if (data.transports) {
    try {
      transports = JSON.parse(data.transports);
    } catch {
      transports = String(data.transports).split(",").filter(Boolean);
    }
  }
  return {
    credentialId: data.credential_id,
    slug: data.slug,
    publicKey: data.public_key,
    counter: Number(data.counter || 0),
    transports,
  };
}

export async function countPasskeys(slug) {
  const { count, error } = await db()
    .from("passkeys")
    .select("credential_id", { count: "exact", head: true })
    .eq("slug", slug);
  check(error);
  return count || 0;
}

export async function updatePasskeyCounter(credentialId, counter) {
  const { error } = await db()
    .from("passkeys")
    .update({ counter })
    .eq("credential_id", credentialId);
  check(error);
}

export async function deletePasskeysForVendor(slug) {
  const { error } = await db().from("passkeys").delete().eq("slug", slug);
  check(error);
}

export async function saveChallenge(challenge, slug) {
  const id = `ch_${randomUUID().replace(/-/g, "")}`;
  const { error } = await db().from("webauthn_challenges").insert({
    id,
    slug: slug || null,
    challenge,
    created_at: new Date().toISOString(),
  });
  check(error);
  return id;
}

export async function takeChallenge(id) {
  const { data, error } = await db()
    .from("webauthn_challenges")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  check(error);
  if (!data) return null;
  const { error: deleteError } = await db()
    .from("webauthn_challenges")
    .delete()
    .eq("id", id);
  check(deleteError);
  const createdAt = new Date(data.created_at).getTime();
  if (!Number.isFinite(createdAt) || Date.now() - createdAt >= 5 * 60 * 1000) return null;
  return data;
}

export async function updateVendorPayout(slug, { phone, network, subaccountCode }) {
  const { data, error } = await db()
    .from("vendors")
    .update({
      payout_phone: phone,
      payout_network: network,
      subaccount_code: subaccountCode,
    })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function updateVendorLogo(slug, logo) {
  const { data, error } = await db()
    .from("vendors")
    .update({ logo })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

export async function setVendorPlan(slug, plan) {
  if (plan !== "free" && plan !== "premium") {
    throw new Error("Invalid vendor plan.");
  }

  const { data, error } = await db()
    .from("vendors")
    .update({ plan })
    .eq("slug", slug)
    .select()
    .maybeSingle();
  check(error);
  return toVendor(data);
}

// Sale requests: the amount a vendor is asking for right now.
// status: open | pending | paid | failed | cancelled | expired

export async function getRequest(id) {
  const { data, error } = await db()
    .from("requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  check(error);
  if (!data) return null;

  const request = toRequest(data);
  if (
    (request.status === "open" || request.status === "failed") &&
    Date.now() > request.expiresAt
  ) {
    const { error: updateError } = await db()
      .from("requests")
      .update({ status: "expired" })
      .eq("id", id)
      .in("status", ["open", "failed"]);
    check(updateError);
    request.status = "expired";
  }
  return request;
}

export async function createRequest(slug, amount) {
  const vendor = await getVendor(slug);
  if (!vendor) return null;

  // Cancel anything still waiting for this vendor.
  const { error: cancelError } = await db()
    .from("requests")
    .update({ status: "cancelled" })
    .eq("slug", slug)
    .in("status", ["open", "failed"]);
  check(cancelError);

  const { data, error } = await db()
    .from("requests")
    .insert({
      id: `rq_${randomUUID().replace(/-/g, "")}`,
      slug,
      amount,
      status: "open",
      expires_at: new Date(Date.now() + REQUEST_TTL_MS).toISOString(),
    })
    .select()
    .single();
  check(error);

  const { error: linkError } = await db()
    .from("vendors")
    .update({ current_request_id: data.id })
    .eq("slug", slug);
  check(linkError);

  return toRequest(data);
}

export async function createCustomerRequest(slug, amount) {
  const { data, error } = await db()
    .from("requests")
    .insert({
      id: `rq_${randomUUID().replace(/-/g, "")}`,
      slug,
      amount,
      status: "open",
      expires_at: new Date(Date.now() + REQUEST_TTL_MS).toISOString(),
    })
    .select()
    .single();
  check(error);
  return toRequest(data);
}

export async function updateRequest(id, changes) {
  const row = {};
  if ("status" in changes) row.status = changes.status;
  if ("reference" in changes) row.reference = changes.reference;
  if ("maskedPhone" in changes) row.masked_phone = changes.maskedPhone;
  if ("message" in changes) row.message = changes.message;

  const { data, error } = await db()
    .from("requests")
    .update(row)
    .eq("id", id)
    .select()
    .maybeSingle();
  check(error);
  return toRequest(data);
}

// Moves a request from open/failed to pending in ONE step, so two buyers
// (or a double tap) can never both start a payment. Returns null if someone
// else got there first, or if the request has expired.
export async function lockRequestForPayment(id, { reference, maskedPhone }) {
  const { data, error } = await db()
    .from("requests")
    .update({
      status: "pending",
      reference,
      masked_phone: maskedPhone,
      message: "",
    })
    .eq("id", id)
    .in("status", ["open", "failed"])
    .gt("expires_at", new Date().toISOString())
    .select()
    .maybeSingle();
  check(error);
  return toRequest(data);
}

export function toPublicRequest(request) {
  return {
    id: request.id,
    amount: request.amount,
    status: request.status,
    message: request.message || "",
    maskedPhone: request.maskedPhone || "",
    expiresAt: request.expiresAt,
  };
}

// Payments

export async function savePayment(payment) {
  const { data, error } = await db()
    .from("payments")
    .insert({
      reference: payment.reference,
      request_id: payment.requestId,
      slug: payment.slug,
      vendor_name: payment.vendorName,
      phone: payment.phone,
      network: payment.network,
      amount: payment.amount,
      status: payment.status,
      message: payment.message || "",
      // A charge can already be successful when it is first saved (test mode
      // does this). Set paid_at here too, or today's totals will miss it.
      paid_at: payment.status === "success" ? new Date().toISOString() : null,
    })
    .select()
    .single();
  check(error);
  return toPaymentObj(data);
}

export async function getPayment(reference) {
  const { data, error } = await db()
    .from("payments")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();
  check(error);
  return toPaymentObj(data);
}

export async function listVendorPayments(slug, limit) {
  const { data, error } = await db()
    .from("payments")
    .select("*")
    .eq("slug", slug)
    .order("created_at", { ascending: false })
    .limit(limit);
  check(error);
  return data.map(toPaymentObj);
}

export async function getTodayStats(slug) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const { data, error } = await db()
    .from("payments")
    .select("amount, paid_at")
    .eq("slug", slug)
    .eq("status", "success")
    .not("reference", "like", "sp-test-%")
    .gte("paid_at", today.toISOString());
  check(error);
  const total = data.reduce((sum, payment) => sum + Number(payment.amount), 0);
  return {
    count: data.length,
    total: Math.round((total + Number.EPSILON) * 100) / 100,
  };
}

export async function updatePayment(reference, changes) {
  const row = {};
  if ("status" in changes) row.status = changes.status;
  if ("message" in changes) row.message = changes.message;
  if (changes.status === "success") row.paid_at = new Date().toISOString();

  const { data, error } = await db()
    .from("payments")
    .update(row)
    .eq("reference", reference)
    .select()
    .maybeSingle();
  check(error);
  return toPaymentObj(data);
}

// What the buyer's browser is allowed to see. The phone number stays on the server.
export function toPublic(payment) {
  return {
    reference: payment.reference,
    status: payment.status,
    message: payment.message || "",
    amount: payment.amount,
    vendorName: payment.vendorName,
    network: payment.network,
    testMode: payment.testMode === true,
  };
}

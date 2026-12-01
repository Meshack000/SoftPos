import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny, checkPin, lockMessage } from "@/lib/vendorAuth";
import {
  getNameChangeStatus,
  getVendorByUsername,
  updateVendorName,
  updateVendorUsername,
  recordNameChange,
  registerFailure,
  clearFailures,
} from "@/lib/store";
import { normalizeUsername, validateUsername } from "@/lib/credentials";

export const GET = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const { vendor } = manager;
  return NextResponse.json({
    ok: true,
    name: vendor.name,
    username: vendor.username,
    nameStatus: await getNameChangeStatus(vendor.slug, "name"),
    usernameStatus: await getNameChangeStatus(vendor.slug, "username"),
  });
});

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const body = await request.json().catch(() => null);
  if (body?.acknowledged !== true) {
    return NextResponse.json({ error: "Please confirm that you understand." }, { status: 400 });
  }
  const { vendor } = manager;
  if (vendor.managerLockedUntil && vendor.managerLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.managerLockedUntil) }, { status: 429 });
  }
  if (!checkPin(String(body?.pin || ""), vendor.managerSalt, vendor.managerHash)) {
    await registerFailure(vendor.slug, "manager");
    return NextResponse.json({ error: "Wrong manager PIN." }, { status: 403 });
  }
  await clearFailures(vendor.slug, "manager");

  const kind = body?.kind;
  if (kind !== "name" && kind !== "username") {
    return NextResponse.json({ error: "Invalid change type." }, { status: 400 });
  }
  const status = await getNameChangeStatus(vendor.slug, kind);
  if (status.remaining === 0) {
    const date = new Date(status.nextAt).toLocaleDateString();
    const word = kind === "name" ? "shop name" : "username";
    return NextResponse.json(
      { error: `You can change your ${word} only 2 times every 30 days. You can change it again on ${date}.`, nextAt: status.nextAt },
      { status: 429 }
    );
  }

  if (kind === "name") {
    const name = String(body?.value || "").trim();
    if (name.length < 2 || name.length > 40) {
      return NextResponse.json({ error: "Shop name must be 2 to 40 characters." }, { status: 400 });
    }
    if (name === vendor.name) {
      return NextResponse.json({ error: "Choose a different shop name." }, { status: 400 });
    }
    await updateVendorName(vendor.slug, name);
    await recordNameChange(vendor.slug, "name", vendor.name, name);
  } else {
    const username = normalizeUsername(body?.value);
    const usernameError = validateUsername(username);
    if (usernameError) return NextResponse.json({ error: usernameError }, { status: 400 });
    if (username === vendor.username) {
      return NextResponse.json({ error: "Choose a different username." }, { status: 400 });
    }
    if (await getVendorByUsername(username)) {
      return NextResponse.json({ error: "That username is taken." }, { status: 409 });
    }
    try {
      await updateVendorUsername(vendor.slug, username);
    } catch (error) {
      if (error.message === "USERNAME_TAKEN") {
        return NextResponse.json({ error: "That username is taken." }, { status: 409 });
      }
      throw error;
    }
    await recordNameChange(vendor.slug, "username", vendor.username, username);
  }

  const updated = await authManager(request);
  const nameStatus = await getNameChangeStatus(vendor.slug, "name");
  const usernameStatus = await getNameChangeStatus(vendor.slug, "username");
  return NextResponse.json({
    ok: true,
    name: kind === "name" ? String(body.value).trim() : updated.vendor.name,
    username: kind === "username" ? normalizeUsername(body.value) : updated.vendor.username,
    nameStatus,
    usernameStatus,
  });
});

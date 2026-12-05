"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clearVendorSession,
  getVendorLastActive,
  readVendorSession,
  saveVendorSession,
  setVendorLastActive,
} from "@/lib/vendorSessionStorage";

const SESSION_MS = 2 * 60 * 60 * 1000;

export default function useVendorSession(required) {
  const router = useRouter();
  const signingOut = useRef(false);
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const [role, setRole] = useState("");
  const [profile, setProfileState] = useState(null);
  const [saved, setSaved] = useState(null);

  const clear = useCallback(() => {
    clearVendorSession();
  }, []);

  const signOut = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    try {
      if (token) {
        await fetch("/api/vendor/logout", {
          method: "POST",
          headers: { "x-vendor-token": token },
        });
      }
    } finally {
      clear();
      router.replace("/terminal");
    }
  }, [clear, router, token]);

  const authFetch = useCallback(async (url, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (token) headers.set("x-vendor-token", token);
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      clear();
      router.replace("/terminal");
    } else if (res.status === 403 && required === "manager") {
      router.replace("/staff");
    }
    return res;
  }, [clear, required, router, token]);

  const refreshProfile = useCallback(async () => {
    if (!token) return null;
    const res = await authFetch("/api/vendor/profile", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return null;
    const nextProfile = data.profile;
    setProfileState(nextProfile);
    setRole(nextProfile.role);
    const stored = readVendorSession() || saved;
    if (stored) {
      const updated = { ...stored, role: nextProfile.role };
      saveVendorSession(updated);
    }
    if (required === "manager" && nextProfile.role !== "manager") {
      router.replace("/staff");
    }
    return nextProfile;
  }, [authFetch, router, saved, required, token]);

  useEffect(() => {
    const stored = readVendorSession();
    if (!stored?.token) {
      router.replace("/terminal");
      return;
    }
    setSaved(stored);
    setToken(stored.token);
    setRole(stored.role || "staff");
  }, [router]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      const res = await authFetch("/api/vendor/profile", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!active) return;
      if (res.status === 401) {
        clear();
        router.replace("/terminal");
        return;
      }
      if (!res.ok) {
        setReady(true);
        return;
      }
      const nextProfile = data.profile;
      setProfileState(nextProfile);
      setRole(nextProfile.role);
      const updated = { ...saved, role: nextProfile.role };
      saveVendorSession(updated);
      if (required === "manager" && nextProfile.role !== "manager") {
        router.replace("/staff");
        return;
      }
      setReady(true);
    })();
    return () => { active = false; };
  }, [authFetch, clear, router, saved, required, token]);

  useEffect(() => {
    if (!ready) return;
    let lastActivityWrite = getVendorLastActive();
    if (!lastActivityWrite) {
      lastActivityWrite = Date.now();
      setVendorLastActive(lastActivityWrite);
    }
    function checkIdle() {
      const lastActive = getVendorLastActive();
      if (lastActive && Date.now() - lastActive > SESSION_MS) {
        clear();
        router.replace("/terminal?reason=timeout");
      }
    }
    function markActivity() {
      const now = Date.now();
      if (now - lastActivityWrite < 30000) return;
      setVendorLastActive(now);
      lastActivityWrite = now;
    }
    function visible() {
      if (document.visibilityState === "visible") checkIdle();
    }
    checkIdle();
    const interval = setInterval(checkIdle, 60000);
    window.addEventListener("pointerdown", markActivity);
    window.addEventListener("keydown", markActivity);
    window.addEventListener("scroll", markActivity);
    window.addEventListener("touchstart", markActivity, { passive: true });
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pointerdown", markActivity);
      window.removeEventListener("keydown", markActivity);
      window.removeEventListener("scroll", markActivity);
      window.removeEventListener("touchstart", markActivity);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [clear, ready, router]);

  function setProfile(next) {
    setProfileState(next);
  }

  return { ready, token, role, profile, setProfile, refreshProfile, authFetch, signOut };
}

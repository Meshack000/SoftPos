const STORE_KEY = "softpos_vendor";
const LAST_ACTIVE_KEY = "softpos_last_active";

function getStorages() {
  if (typeof window === "undefined") return [];

  return ["localStorage", "sessionStorage"]
    .map((key) => {
      try {
        return window[key];
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function readVendorSession() {
  for (const storage of getStorages()) {
    try {
      const saved = JSON.parse(storage.getItem(STORE_KEY) || "null");
      if (typeof saved?.token === "string" && saved.token.trim()) return saved;
    } catch {
      // Try the next available storage area.
    }
  }
  return null;
}

export function saveVendorSession(vendor) {
  const saved = JSON.stringify(vendor);
  const lastActive = String(Date.now());

  for (const storage of getStorages()) {
    try {
      storage.setItem(LAST_ACTIVE_KEY, lastActive);
      storage.setItem(STORE_KEY, saved);
      return true;
    } catch {
      // Fall back to the next available storage area.
    }
  }
  return false;
}

export function clearVendorSession() {
  for (const storage of getStorages()) {
    try {
      storage.removeItem(STORE_KEY);
      storage.removeItem(LAST_ACTIVE_KEY);
    } catch {
      // Continue clearing other available storage areas.
    }
  }
}

export function getVendorLastActive() {
  let latest = 0;
  for (const storage of getStorages()) {
    try {
      if (!storage.getItem(STORE_KEY)) continue;
      const value = Number(storage.getItem(LAST_ACTIVE_KEY));
      if (Number.isFinite(value)) latest = Math.max(latest, value);
    } catch {
      // Ignore unavailable storage areas.
    }
  }
  return latest;
}

export function setVendorLastActive(value) {
  const lastActive = String(value);
  for (const storage of getStorages()) {
    try {
      if (!storage.getItem(STORE_KEY)) continue;
      storage.setItem(LAST_ACTIVE_KEY, lastActive);
      return true;
    } catch {
      // Fall back to the next available storage area.
    }
  }
  return false;
}

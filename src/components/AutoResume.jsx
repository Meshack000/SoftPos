"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AutoResume() {
  const router = useRouter();

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("softpos_vendor") || "null");
      if (typeof saved?.token === "string" && saved.token.trim()) {
        router.replace(saved.role === "manager" ? "/profile" : "/staff");
      }
    } catch {
      // Leave the public landing page visible when browser storage is unavailable or invalid.
    }
  }, [router]);

  return null;
}

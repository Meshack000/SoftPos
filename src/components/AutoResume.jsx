"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { readVendorSession } from "@/lib/vendorSessionStorage";

export default function AutoResume() {
  const router = useRouter();

  useEffect(() => {
    const saved = readVendorSession();
    if (saved) {
      router.replace(saved.role === "manager" ? "/profile" : "/staff");
    }
  }, [router]);

  return null;
}

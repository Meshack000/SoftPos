"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldIcon, UserIcon } from "@/components/Icons";
import ThemeToggle from "@/components/ThemeToggle";

export default function RoleSwitch({ className = "" }) {
  const [role, setRole] = useState("");
  const router = useRouter();

  useEffect(() => {
    function readRole() {
      try {
        const saved = JSON.parse(localStorage.getItem("softpos_vendor") || "null");
        setRole(saved?.token ? (saved.role === "manager" ? "manager" : "staff") : "");
      } catch {
        setRole("");
      }
    }
    readRole();
    window.addEventListener("storage", readRole);
    return () => window.removeEventListener("storage", readRole);
  }, []);

  async function switchToStaff() {
    try {
      const saved = JSON.parse(localStorage.getItem("softpos_vendor") || "{}");
      if (role === "manager") {
        await fetch("/api/vendor/role", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-vendor-token": saved.token,
          },
          body: JSON.stringify({ role: "staff" }),
        });
      }
      localStorage.setItem("softpos_vendor", JSON.stringify({ ...saved, role: "staff" }));
      router.replace("/staff");
    } catch {
      router.replace("/staff");
    }
  }

  return (
    <div className={`flex max-w-full flex-wrap items-center justify-end gap-2 ${className}`}>
      <ThemeToggle />
      {role === "manager" && (
        <nav
          aria-label="Switch signed-in role"
          className="inline-flex rounded-2xl border border-line bg-surface p-1"
        >
          <button
            type="button"
            onClick={switchToStaff}
            className={`flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold ${
              role === "staff" ? "bg-brand text-on-brand" : "text-muted"
            }`}
          >
            <UserIcon className="h-4 w-4" />
            Staff
          </button>
          <button
            type="button"
            onClick={() => router.replace(role === "manager" ? "/profile" : "/role?manager=1")}
            className={`flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold ${
              role === "manager" ? "bg-brand text-on-brand" : "text-muted"
            }`}
          >
            <ShieldIcon className="h-4 w-4" />
            Manager
          </button>
        </nav>
      )}
    </div>
  );
}

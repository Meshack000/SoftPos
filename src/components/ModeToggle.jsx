"use client";

import { ShieldIcon, UserIcon } from "@/components/Icons";

export default function ModeToggle({ value = "staff", onChange }) {
  return (
    <div className="vp-seg" role="group" aria-label="Switch user">
      <span className="sr-only">Switch user</span>
      <button
        type="button"
        aria-pressed={value === "manager"}
        onClick={() => onChange("manager")}
      >
        <ShieldIcon className="h-[14px] w-[14px]" />
        Manager
      </button>
      <button
        type="button"
        aria-pressed={value === "staff"}
        onClick={() => onChange("staff")}
      >
        <UserIcon className="h-[14px] w-[14px]" />
        Staff
      </button>
    </div>
  );
}

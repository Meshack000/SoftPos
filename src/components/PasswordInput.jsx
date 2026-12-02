"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/Icons";

export default function PasswordInput({
  showLabel = "Show",
  hideLabel = "Hide",
  className = "",
  compact = false,
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);

  const inputClass = compact
    ? "h-11 w-full rounded-xl border border-line bg-page pl-3.5 pr-11 text-base"
    : "mt-1 w-full rounded-ui border border-line bg-surface px-4 py-3 pr-12 text-lg";
  const buttonClass = compact
    ? "absolute right-0.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-soft"
    : "absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-ui text-muted hover:bg-soft";

  return (
    <div className="relative">
      <input
        {...inputProps}
        type={visible ? "text" : "password"}
        className={`${inputClass} ${className}`}
      />
      <button
        type="button"
        aria-label={visible ? hideLabel : showLabel}
        onClick={() => setVisible((current) => !current)}
        className={buttonClass}
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

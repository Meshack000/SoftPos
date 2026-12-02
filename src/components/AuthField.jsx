"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon, LockIcon } from "@/components/Icons";

export default function AuthField({
  icon,
  type = "text",
  password = false,
  className = "",
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);
  const Icon = password ? LockIcon : icon;

  return (
    <div className={`vp-field ${className}`}>
      {Icon && <Icon className="h-[22px] w-[22px] shrink-0 text-[#00663A]" />}
      <input
        {...inputProps}
        type={password ? (visible ? "text" : "password") : type}
      />
      {password && (
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((current) => !current)}
          className="grid h-10 w-10 shrink-0 place-items-center text-brand"
        >
          {visible ? (
            <EyeOffIcon className="h-5 w-5" />
          ) : (
            <EyeIcon className="h-5 w-5" />
          )}
        </button>
      )}
    </div>
  );
}

"use client";

import { useId, useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/Icons";

export default function AuthField({
  label,
  hint,
  icon: Icon,
  type = "text",
  password = false,
  className = "",
  ...inputProps
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      {hint && <p className="text-xs leading-relaxed text-muted">{hint}</p>}
      <div className="flex h-12 items-center gap-2.5 rounded-ui border border-line bg-surface px-3.5 transition focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15">
        {Icon && <Icon className="h-5 w-5 shrink-0 text-muted" />}
        <input
          id={id}
          {...inputProps}
          type={password ? (visible ? "text" : "password") : type}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted/70 focus-visible:outline-none"
        />
        {password && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible((current) => !current)}
            className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
          >
            {visible ? (
              <EyeOffIcon className="h-5 w-5" />
            ) : (
              <EyeIcon className="h-5 w-5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

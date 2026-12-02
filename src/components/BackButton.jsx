"use client";

import { useRouter } from "next/navigation";
import { BackIcon } from "@/components/Icons";

const VARIANTS = {
  text: "inline-flex items-center gap-1 text-sm font-bold text-muted transition hover:text-ink",
  icon: "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-muted transition hover:bg-soft hover:text-ink",
};

export default function BackButton({
  fallbackHref = "/",
  label = "Back",
  variant = "text",
  className = "",
  iconClassName = "h-5 w-5",
}) {
  const router = useRouter();

  function goBack() {
    if (typeof window === "undefined") return;
    // Use real browser history so "Back" always returns to the previous page.
    if (window.history.length > 1) {
      router.back();
      return;
    }
    if (fallbackHref) router.push(fallbackHref);
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label={label}
      className={`${VARIANTS[variant] || VARIANTS.text} ${className}`}
    >
      <BackIcon className={iconClassName} />
      {variant === "text" && label}
    </button>
  );
}

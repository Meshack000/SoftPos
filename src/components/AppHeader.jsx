import Link from "next/link";
import { BackIcon } from "@/components/Icons";

export default function AppHeader({ children, backHref }) {
  return (
    <header className="flex min-h-[4.5rem] items-center justify-between gap-3 rounded-2xl border border-line bg-soft/50 px-3 py-2 sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Back"
            className="group grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white text-muted transition-colors hover:border-brand hover:text-brand"
          >
            <BackIcon className="h-5 w-5 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        )}
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-offset-4"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-lg font-bold text-white">
            S
          </span>
          <span className="min-w-0">
            <span className="block font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-brand">
              SoftPOS
            </span>
            <span className="mt-0.5 block text-[11px] font-medium leading-tight text-muted">
              Payments, made simple
            </span>
          </span>
        </Link>
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-2 [&>a]:transition [&>a]:duration-150">
          {children}
        </div>
      )}
    </header>
  );
}

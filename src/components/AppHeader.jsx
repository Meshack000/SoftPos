import Link from "next/link";
import { BackIcon } from "@/components/Icons";
import BrandLogo from "@/components/BrandLogo";
import ThemeToggle from "@/components/ThemeToggle";

export default function AppHeader({ children, backHref }) {
  return (
    <header className="flex min-h-[4.5rem] items-center justify-between gap-3 rounded-2xl border border-line/80 bg-surface px-3 py-2 shadow-[0_8px_24px_rgba(31,35,40,0.06)] sm:px-4 xl:hidden">
      <div className="flex min-w-0 items-center gap-2.5">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Back"
            className="group grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:border-brand/30 hover:bg-soft hover:text-brand"
          >
            <BackIcon className="h-5 w-5 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        )}
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-offset-4"
        >
          <span className="min-w-0">
            <BrandLogo className="w-32 transition-opacity group-hover:opacity-80" />
            <span className="mt-0.5 block text-[11px] font-medium leading-tight text-muted">
              Payments, made simple
            </span>
          </span>
        </Link>
      </div>
      <div className="flex shrink-0 items-center gap-2 [&>a]:transition [&>a]:duration-150">
        {children}
        <ThemeToggle />
      </div>
    </header>
  );
}

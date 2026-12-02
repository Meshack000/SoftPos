import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import ThemeToggle from "@/components/ThemeToggle";
import VendorPaySplash from "@/components/VendorPaySplash";
import { DesktopSidebar } from "@/components/Desktop";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 sm:py-12 xl:ml-[264px] xl:max-w-none xl:items-center xl:justify-center xl:px-12">
      <VendorPaySplash />
      <DesktopSidebar active="home" />

      <header className="flex w-full items-center justify-between gap-3 xl:hidden">
        <BrandLogo className="w-32" />
        <ThemeToggle />
      </header>

      <div className="w-full max-w-md flex-1 flex flex-col justify-center py-8 xl:flex-none xl:py-0">
        <section className="rounded-2xl border border-line/80 bg-surface p-6 shadow-[0_12px_32px_rgba(31,35,40,0.06)] sm:p-8 dark:shadow-none">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Get paid with a tap.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Accept MoMo payments from any NFC phone.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/terminal"
              className="flex h-14 items-center justify-center rounded-ui bg-brand text-base font-semibold text-on-brand transition hover:bg-brand-dark"
            >
              Vendor sign in
            </Link>
            <Link
              href="/program"
              className="flex h-14 items-center justify-center rounded-ui border border-line bg-surface text-base font-semibold text-ink transition hover:bg-soft"
            >
              Set up a vendor card
            </Link>
          </div>

          <p className="mt-6 text-center text-sm text-muted">
            <Link href="/help" className="font-semibold transition hover:text-ink">
              Need help?
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

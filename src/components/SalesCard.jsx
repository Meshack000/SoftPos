import { NfcIcon } from "@/components/Icons";

export default function SalesCard({ today, items }) {
  const last = [...(items || [])].find(
    (item) => item.status === "success" && !item.testMode
  );
  const lastTime = last?.paidAt
    ? new Date(last.paidAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "-";

  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand via-brand to-brand-dark p-6 text-on-brand shadow-lg shadow-brand/20 xl:p-8">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-on-brand/10 blur-2xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-12 h-48 w-48 rounded-full bg-on-brand/5 blur-2xl"
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-on-brand/80">Today&apos;s sales</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-on-brand/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide">
            <span className="h-1.5 w-1.5 rounded-full bg-on-brand" />
            Live
          </span>
        </div>

        <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-semibold text-on-brand/70">GHS</span>
          <span className="text-4xl font-bold leading-none tracking-tight xl:text-5xl">
            {Number(today?.total || 0).toFixed(2)}
          </span>
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-on-brand/15 pt-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-on-brand/60">
              Payments received
            </p>
            <p className="mt-1 text-xl font-bold">{today?.count || 0}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-on-brand/60">
              Last payment
            </p>
            <p className="mt-1 text-xl font-bold">{lastTime}</p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-0 hidden text-on-brand/10 sm:block"
        >
          <NfcIcon className="h-28 w-28" />
        </span>
      </div>
    </section>
  );
}

import PublicSiteShell, { BusinessContactDetails } from "@/components/PublicSiteShell";

export const metadata = {
  title: "Terms | vendor Pay",
  description: "Terms for shops using vendor Pay to collect mobile money payments.",
};

export default function TermsPage() {
  return (
    <PublicSiteShell>
      <main className="vp-card my-6 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:my-10 sm:p-10">
        <p className="inline-flex rounded-full bg-soft px-4 py-2 text-sm font-semibold text-muted">
          Draft, to be reviewed by the business owner.
        </p>
        <h1 className="mt-6 text-3xl font-extrabold">Terms</h1>
        <p className="mt-2 text-sm text-muted">Last updated: December 3, 2026</p>

        <div className="mt-8 space-y-7 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold">The service</h2>
            <p className="mt-2 text-muted">
              vendor Pay lets shops collect mobile money payments.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Shop accounts</h2>
            <p className="mt-2 text-muted">
              Shop accounts are created by our team after checking the payout number.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Keeping account details private</h2>
            <p className="mt-2 text-muted">
              The shop is responsible for keeping its manager PIN and password private.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Payments</h2>
            <p className="mt-2 text-muted">
              Payments depend on Paystack and the mobile money networks.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Disputes, refunds and contact</h2>
            <p className="mt-2 text-muted">
              Contact us about disputes and refunds.
            </p>
            <BusinessContactDetails className="mt-3 flex flex-col gap-3 text-muted" />
          </section>
        </div>
      </main>
    </PublicSiteShell>
  );
}

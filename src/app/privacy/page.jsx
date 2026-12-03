import PublicSiteShell, { BusinessContactDetails } from "@/components/PublicSiteShell";

export const metadata = {
  title: "Privacy | vendor Pay",
  description: "How vendor Pay uses information needed to process mobile money payments.",
};

export default function PrivacyPage() {
  return (
    <PublicSiteShell>
      <main className="vp-card my-6 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:my-10 sm:p-10">
        <p className="inline-flex rounded-full bg-soft px-4 py-2 text-sm font-semibold text-muted">
          Draft, to be reviewed by the business owner.
        </p>
        <h1 className="mt-6 text-3xl font-extrabold">Privacy</h1>
        <p className="mt-2 text-sm text-muted">Last updated: December 3, 2026</p>

        <div className="mt-8 space-y-7 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold">What information we collect</h2>
            <p className="mt-2 text-muted">
              For a payment, we collect the customer&apos;s mobile money number, network, amount
              and payment reference. For the shop account, we collect the shop&apos;s name,
              username and payout number.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Why we use it</h2>
            <p className="mt-2 text-muted">
              We use this information to process the payment and show the shop its transactions.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Payment processing and PINs</h2>
            <p className="mt-2 text-muted">
              Payments are processed by Paystack. We never collect a customer&apos;s MoMo PIN.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold">Contact us</h2>
            <BusinessContactDetails className="mt-2 flex flex-col gap-3 text-muted" />
          </section>
        </div>
      </main>
    </PublicSiteShell>
  );
}

import PublicSiteShell, { BusinessContactDetails } from "@/components/PublicSiteShell";
import { BUSINESS } from "@/lib/business";

export const metadata = {
  title: "Contact vendor Pay",
  description: "Contact vendor Pay about getting started, setup or current pricing.",
};

export default function GetStartedPage() {
  return (
    <PublicSiteShell>
      <main className="vp-card my-6 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:my-10 sm:p-10">
        <h1 className="text-3xl font-extrabold">Get started with {BUSINESS.name}</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted">
          Contact us about setting up vendor Pay for your shop, current pricing, or a question
          about a payment.
        </p>
        <BusinessContactDetails className="mt-6 flex flex-col gap-4 text-muted" />
      </main>
    </PublicSiteShell>
  );
}

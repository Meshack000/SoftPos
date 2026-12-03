import PublicSiteShell, { BusinessContactDetails } from "@/components/PublicSiteShell";
import { BUSINESS } from "@/lib/business";

export const metadata = {
  title: "About vendor Pay",
  description: "About vendor Pay and how to contact the business.",
};

export default function AboutPage() {
  return (
    <PublicSiteShell>
      <main className="vp-card my-6 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:my-10 sm:p-10">
        <h1 className="text-3xl font-extrabold">About</h1>
        {(BUSINESS.operator || BUSINESS.location) && (
          <p className="mt-4 leading-relaxed text-muted">
            {BUSINESS.operator && <>Operated by {BUSINESS.operator}</>}
            {BUSINESS.operator && BUSINESS.location && ", "}
            {BUSINESS.location && BUSINESS.location}
            {(BUSINESS.operator || BUSINESS.location) && "."}
          </p>
        )}
        <BusinessContactDetails className="mt-5 flex flex-col gap-3 text-muted" />
      </main>
    </PublicSiteShell>
  );
}

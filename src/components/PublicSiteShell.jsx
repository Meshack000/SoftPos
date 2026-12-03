import Link from "next/link";
import { BUSINESS } from "@/lib/business";

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/get-started", label: "Contact" },
];

export function BusinessContactDetails({ className = "" }) {
  const phones = BUSINESS.phones.filter(Boolean);

  return (
    <div className={className}>
      {BUSINESS.email && (
        <p>
          Email:{" "}
          <a className="font-semibold text-brand underline underline-offset-4" href={`mailto:${BUSINESS.email}`}>
            {BUSINESS.email}
          </a>
        </p>
      )}
      {phones.length > 0 && (
        <div>
          <p>Phone:</p>
          <ul className="mt-1 flex flex-col gap-1">
            {phones.map((phone) => (
              <li key={phone}>
                <a
                  className="font-semibold text-brand underline underline-offset-4"
                  href={`tel:${phone.replace(/\s/g, "")}`}
                >
                  {phone}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function PublicSiteShell({ aboutHref = "/about", children }) {
  return (
    <div className="vp-bg-app min-h-screen bg-page text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link aria-label={`${BUSINESS.name} home`} className="inline-flex items-center" href="/">
          <img
            alt={BUSINESS.name}
            className="h-auto w-36 sm:w-40"
            height="42"
            src="/brand/wordmark-dark.png"
            width="188"
          />
        </Link>
        <Link
          className="vp-btn-primary inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          href="/terminal"
        >
          Sign in
        </Link>
      </header>

      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">{children}</div>

      <footer className="mx-auto mt-12 max-w-6xl px-5 pb-8 sm:px-8">
        <nav
          aria-label="Footer"
          className="vp-card flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-line bg-surface px-5 py-4 text-sm text-muted"
        >
          {footerLinks.map(({ href, label }) => (
            <Link
              className="vp-btn-light rounded-full px-2 py-1 font-semibold text-brand hover:bg-soft"
              href={href === "/about" ? aboutHref : href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}

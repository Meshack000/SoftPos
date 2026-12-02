import Link from "next/link";
import { ChevronRightIcon } from "@/components/Icons";

export function SettingsGroup({ title, children }) {
  return (
    <section>
      <h2 className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-muted">{title}</h2>
      <div className="mt-2 divide-y divide-line/70 overflow-hidden rounded-2xl border border-line bg-surface">
        {children}
      </div>
    </section>
  );
}

export function SettingsRow({ href, onClick, Icon, title, subtitle, danger = false, right }) {
  const content = (
    <>
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
          danger ? "bg-danger/10 text-danger" : "bg-soft text-brand"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${danger ? "text-danger" : ""}`}>
          {title}
        </span>
        {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
      </span>
      {right ?? <ChevronRightIcon className="h-5 w-5 shrink-0 text-muted" />}
    </>
  );

  const className =
    "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-soft/60";

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    );
  }

  return <div className="flex w-full items-center gap-3 px-4 py-3.5 text-left">{content}</div>;
}

import { ArrowDownIcon, ReceiptIcon } from "@/components/Icons";
import { NETWORKS } from "@/lib/phone";

const STATUS = {
  success: {
    title: "Payment received",
    label: "Successful",
    pill: "bg-brand/10 text-brand",
    icon: "bg-brand text-on-brand",
  },
  pending: {
    title: "Awaiting approval",
    label: "Pending",
    pill: "bg-gold/10 text-gold",
    icon: "bg-gold/10 text-gold",
  },
  failed: {
    title: "Payment failed",
    label: "Failed",
    pill: "bg-danger/10 text-danger",
    icon: "bg-danger text-white",
  },
};

function transactionDate(transaction) {
  const date = new Date(transaction.createdAt);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
}

export default function TransactionList({ items = [], emptyLabel }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-soft text-muted">
          <ReceiptIcon className="h-6 w-6" />
        </span>
        <div>
          <p className="font-semibold">No transactions yet</p>
          <p className="mt-1 text-sm text-muted">
            {emptyLabel || "Payments taken with your card will show up here."}
          </p>
        </div>
      </div>
    );
  }

  const groups = [...items]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .reduce((result, item) => {
      const date = transactionDate(item);
      (result[date] ||= []).push(item);
      return result;
    }, {});

  return (
    <div className="flex flex-col gap-6">
      {Object.entries(groups).map(([date, entries]) => (
        <section key={date}>
          <h3 className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-muted">
            {date}
          </h3>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line/70">
            {entries.map((transaction) => {
              const status = STATUS[transaction.status] || STATUS.failed;
              const title = transaction.testMode
                ? transaction.status === "success"
                  ? "Test payment approved"
                  : transaction.status === "pending"
                    ? "Test payment pending"
                    : "Test payment not approved"
                : status.title;
              const timeValue =
                transaction.status === "success" ? transaction.paidAt : transaction.createdAt;
              const time = timeValue
                ? new Date(timeValue).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : "-";

              return (
                <div
                  key={transaction.id}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-soft/60"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${status.icon}`}>
                    <ArrowDownIcon className="h-5 w-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{title}</p>
                    <p className="truncate text-xs text-muted">
                      {NETWORKS[transaction.network]?.label || transaction.network}
                      {" · "}
                      {transaction.maskedPhone}
                      {" · "}
                      {time}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold tabular-nums">
                      GHS {Number(transaction.amount || 0).toFixed(2)}
                    </p>
                    <span
                      className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${status.pill}`}
                    >
                      {transaction.testMode ? "Test" : status.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

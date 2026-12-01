import { ArrowDownIcon, ClockIcon } from "@/components/Icons";
import { NETWORKS } from "@/lib/phone";

function transactionDate(transaction) {
  const date = new Date(transaction.createdAt);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString();
}

export default function TransactionList({ items = [] }) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-line p-5 text-sm text-muted xl:p-7">
        No transactions yet. Payments will show here.
      </div>
    );
  }
  const groups = [...items].sort((a, b) => b.createdAt - a.createdAt).reduce((result, item) => {
    const date = transactionDate(item);
    (result[date] ||= []).push(item);
    return result;
  }, {});
  return (
    <div className="flex flex-col gap-4">
      {Object.entries(groups).map(([date, entries]) => (
        <section key={date}>
          <h2 className="mb-2 text-sm text-muted">{date}</h2>
          <div className="flex flex-col gap-2">
            {entries.map((transaction) => {
              const status = transaction.status;
              const title = status === "success" ? "Payment received" : status === "pending" ? "Awaiting approval" : "Payment failed";
              const statusLabel = status === "success" ? "Successful" : status === "pending" ? "Awaiting approval" : "Failed";
              const statusClass = status === "success" ? "text-brand" : status === "pending" ? "text-gold" : "text-danger";
              const timeValue = status === "success" ? transaction.paidAt : transaction.createdAt;
              const time = timeValue ? new Date(timeValue).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "-";
              return (
                <div key={transaction.id} className="flex items-center gap-3 rounded-2xl border border-line p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soft text-brand">
                    <ArrowDownIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{title}</p>
                    <p className="text-sm text-muted">
                      GHS {Number(transaction.amount || 0).toFixed(2)} - {NETWORKS[transaction.network]?.label || transaction.network} - {transaction.maskedPhone}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-sm font-bold ${statusClass}`}>{statusLabel}</p>
                    <p className="text-xs text-muted">{time}</p>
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

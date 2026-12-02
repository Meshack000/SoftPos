export default function SalesCard({ today, items }) {
  const last = [...(items || [])].find((item) => item.status === "success");
  const lastTime = last?.paidAt
    ? new Date(last.paidAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "-";
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 xl:p-8">
      <p className="text-sm text-muted">Today's sales</p>
      <p className="mt-1 text-3xl font-bold xl:text-5xl">
        GHS {Number(today?.total || 0).toFixed(2)}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
        <div>
          <p className="text-sm text-muted">Payments received</p>
          <p className="mt-1 font-bold">{today?.count || 0}</p>
        </div>
        <div>
          <p className="text-sm text-muted">Last payment</p>
          <p className="mt-1 font-bold">{lastTime}</p>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { NETWORKS, normalizePhone, detectNetwork } from "@/lib/phone";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  PhoneIcon,
} from "@/components/Icons";

const NETWORK_META = {
  mtn: { short: "MTN", color: "#FFCC00" },
  vod: { short: "Telecel", color: "#E60000" },
  atl: { short: "AirtelTigo", color: "#0057B8" },
};

const inputClass =
  "h-14 w-full rounded-2xl border border-line bg-surface px-4 text-lg font-semibold text-ink placeholder:font-normal placeholder:text-muted";

function detectFromInput(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("233")) digits = `0${digits.slice(3)}`;
  else if (digits.length === 9) digits = `0${digits}`;
  if (digits.length < 3) return null;
  return detectNetwork(digits);
}

function maskPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 7) return digits;
  return `${digits.slice(0, 3)} ••• ${digits.slice(-4)}`;
}

function cleanAmount(raw) {
  const value = String(raw || "").replace(/[^\d.]/g, "");
  const [whole, ...rest] = value.split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
}

function networkShort(key) {
  return NETWORK_META[key]?.short || NETWORKS[key]?.label || key || "";
}

function friendlyLookupNote(message) {
  const text = String(message || "");
  if (/daily limit/i.test(text)) {
    return "Paystack allows 3 name checks per day in test mode. It resets tomorrow — or switch to a live key.";
  }
  if (/timed? ?out/i.test(text)) {
    return "The name check timed out. Try again.";
  }
  if (/could not reach|network|connection/i.test(text)) {
    return "Could not reach Paystack. Check your connection and try again.";
  }
  if (/too many|rate|limit/i.test(text)) {
    return "Too many lookups right now. Try again shortly.";
  }
  return "You can still send the payment with this number.";
}

export default function UssdPayment({ authFetch, onPaid, onViewTransactions }) {
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [lookup, setLookup] = useState({ state: "idle", name: "", note: "" });
  const [lookupNonce, setLookupNonce] = useState(0);

  const cleanPhone = normalizePhone(phone);
  const detected = detectFromInput(phone);
  const amountValue = Math.round((Number(amount) || 0) * 100) / 100;
  const canSubmit = Boolean(cleanPhone && amountValue > 0 && network && !busy);

  // Look up the name registered to the number, shortly after it becomes valid.
  useEffect(() => {
    if (!cleanPhone || !network) {
      setLookup({ state: "idle", name: "", note: "" });
      return;
    }

    let active = true;
    const controller = new AbortController();
    setLookup({ state: "checking", name: "", note: "" });

    const timer = setTimeout(async () => {
      let timedOut = false;
      const abortTimer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 8000);

      try {
        const res = await authFetch(
          `/api/vendor/resolve-phone?phone=${encodeURIComponent(cleanPhone)}&network=${encodeURIComponent(network)}`,
          { cache: "no-store", signal: controller.signal }
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (data.ok && data.name) {
          setLookup({ state: "found", name: data.name, note: "" });
        } else {
          setLookup({
            state: "missing",
            name: "",
            note: friendlyLookupNote(data.message),
          });
        }
      } catch {
        if (active) {
          setLookup({
            state: "missing",
            name: "",
            note: timedOut
              ? "The name check timed out. Try again."
              : "Check your connection and try again.",
          });
        }
      } finally {
        clearTimeout(abortTimer);
      }
    }, 500);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [cleanPhone, network, authFetch, lookupNonce]);

  // Keep checking a pending prompt so the panel updates on its own.
  useEffect(() => {
    if (!result || result.status !== "pending" || !result.reference) return;

    let active = true;
    let attempts = 0;
    const id = setInterval(async () => {
      attempts += 1;
      // Paystack lets the customer approve for up to 180 seconds.
      if (attempts > 50) {
        clearInterval(id);
        return;
      }
      try {
        const res = await fetch(
          `/api/payments/${encodeURIComponent(result.reference)}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (!active || !res.ok || !data.payment) return;
        if (data.payment.status !== "pending") {
          setResult((prev) => (prev ? { ...prev, ...data.payment } : data.payment));
          if (data.payment.status === "success") onPaid?.();
          clearInterval(id);
        }
      } catch {
        // Try again on the next tick.
      }
    }, 4000);

    return () => {
      active = false;
      clearInterval(id);
    };
  }, [result?.reference, result?.status, onPaid]);

  function onPhoneChange(event) {
    const next = event.target.value.replace(/\D/g, "").slice(0, 12);
    setPhone(next);
    if (error) setError("");
    setNetwork(detectFromInput(next) || "");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!cleanPhone) {
      setError("Enter a valid Ghana mobile number, like 0241234567.");
      return;
    }
    if (!network) {
      setError("Choose the customer's mobile money network.");
      return;
    }
    if (!(amountValue > 0)) {
      setError("Enter an amount above zero.");
      return;
    }

    setBusy(true);
    try {
      const res = await authFetch("/api/vendor/ussd-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanPhone,
          amount: amountValue,
          network,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Could not start this payment. Try again.");
        return;
      }

      setResult({ ...data.payment, testMode: data.testMode === true });
      if (data.payment?.status === "success") onPaid?.();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setResult(null);
    setPhone("");
    setAmount("");
    setNetwork("");
    setError("");
    setLookup({ state: "idle", name: "" });
  }

  return (
    <section className="mx-auto w-full max-w-md">
      <h2 className="text-2xl font-bold tracking-tight">MoMo payment</h2>
      <p className="mt-1 text-sm text-muted">
        Enter the customer&apos;s number and amount to request a mobile-money payment.
      </p>

      {result ? (
        <ResultCard
          result={result}
          phone={phone}
          onReset={reset}
          onViewTransactions={onViewTransactions}
        />
      ) : (
        <form
          onSubmit={submit}
          className="mt-5 flex flex-col gap-5 rounded-3xl border border-line bg-surface p-5 shadow-sm"
        >
          <div>
            <label htmlFor="ussd-phone" className="text-sm font-semibold text-ink">
              Phone number
            </label>
            <div className="relative mt-2">
              <PhoneIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <input
                id="ussd-phone"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="024 123 4567"
                value={phone}
                onChange={onPhoneChange}
                className={`${inputClass} pl-12 pr-24`}
              />
              {detected && (
                <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-[11px] font-bold text-ink">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: NETWORK_META[detected].color }}
                  />
                  {networkShort(detected)}
                </span>
              )}
            </div>

            <div
              className="mt-3 rounded-2xl border border-line bg-soft/60 px-4 py-3"
              aria-live="polite"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                Account name
              </p>
              <div className="mt-1 flex min-h-6 flex-wrap items-center gap-2 text-sm">
                {lookup.state === "checking" && (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-brand" />
                    <span className="text-muted">Looking up name…</span>
                  </>
                )}
                {lookup.state === "found" && (
                  <>
                    <CheckCircleIcon className="h-4 w-4 shrink-0 text-brand" />
                    <span className="font-bold text-ink">{lookup.name}</span>
                  </>
                )}
                {lookup.state === "missing" && (
                  <>
                    <span className="font-semibold text-gold">
                      Name check unavailable
                    </span>
                    <button
                      type="button"
                      onClick={() => setLookupNonce((value) => value + 1)}
                      className="ml-auto text-xs font-bold text-brand hover:underline"
                    >
                      Retry
                    </button>
                  </>
                )}
                {lookup.state === "idle" && (
                  <span className="text-muted">
                    {cleanPhone
                      ? "Choose a network to look up the name."
                      : "Waiting for a valid number…"}
                  </span>
                )}
              </div>
              {lookup.state === "missing" && lookup.note && (
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  {lookup.note}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {Object.keys(NETWORKS).map((key) => {
              const selected = network === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setNetwork(key)}
                  className={`relative flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 text-xs font-bold transition ${
                    selected
                      ? "border-brand bg-brand/5 text-ink"
                      : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: NETWORK_META[key].color }}
                  />
                  {NETWORK_META[key].short}
                  {selected && (
                    <CheckIcon className="absolute right-1.5 top-1.5 h-3 w-3 text-brand" />
                  )}
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="ussd-amount" className="text-sm font-semibold text-ink">
              Amount
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">
                GHS
              </span>
              <input
                id="ussd-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(cleanAmount(event.target.value))}
                className={`${inputClass} pl-14`}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-base font-bold text-on-brand shadow-sm shadow-brand/25 transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-line disabled:text-muted disabled:shadow-none"
          >
            {busy ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-on-brand/40 border-t-on-brand" />
                Sending…
              </>
            ) : (
              "Request payment"
            )}
          </button>
        </form>
      )}
    </section>
  );
}

function ResultCard({ result, phone, onReset, onViewTransactions }) {
  const testMode = result.testMode === true;
  const success = result.status === "success";
  const pending = result.status === "pending";
  const tone = success
    ? {
        Icon: CheckCircleIcon,
        wrap: "bg-brand/10 text-brand",
        title: testMode ? "Test payment approved" : "Payment received",
        note: testMode
          ? "Paystack test mode simulated approval. No money moved."
          : "The customer approved the prompt.",
      }
    : pending
      ? {
          Icon: ClockIcon,
          wrap: "bg-gold/15 text-gold",
          title: testMode ? "Test payment pending" : "Prompt sent",
          note: testMode
            ? "No real money moves in test mode, and a live carrier prompt is not guaranteed."
            : "The customer can approve only in the official mobile-money prompt. Never ask them to share their PIN.",
        }
      : {
          Icon: AlertCircleIcon,
          wrap: "bg-danger/10 text-danger",
          title: testMode ? "Test payment not approved" : "Payment not completed",
          note: result.message || "The customer did not approve the prompt.",
        };
  const Icon = tone.Icon;

  return (
    <div
      className="mt-5 rounded-3xl border border-line bg-surface p-6 text-center shadow-sm"
      aria-live="polite"
    >
      <span
        className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${tone.wrap}`}
      >
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="mt-4 text-xl font-bold tracking-tight">{tone.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{tone.note}</p>
      {testMode && (
        <p className="mt-3 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-xs font-semibold text-ink">
          TEST MODE — no real funds move. Never enter or share a MoMo PIN in SoftPos.
        </p>
      )}

      <p className="mt-5 flex items-baseline justify-center gap-1.5">
        <span className="text-sm font-semibold text-muted">GHS</span>
        <span className="text-3xl font-bold tracking-tight">
          {Number(result.amount || 0).toFixed(2)}
        </span>
      </p>
      <p className="mt-1 text-xs text-muted">
        {maskPhone(phone)}
        {result.network ? ` · ${networkShort(result.network)}` : ""}
      </p>

      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          onClick={onReset}
          className="h-12 rounded-2xl bg-brand font-bold text-on-brand transition hover:bg-brand-dark"
        >
          New payment
        </button>
        {onViewTransactions && (
          <button
            type="button"
            onClick={onViewTransactions}
            className="h-11 rounded-2xl border border-line bg-surface text-sm font-bold text-ink transition hover:bg-soft"
          >
            View transactions
          </button>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Keypad from "@/components/Keypad";
import BackButton from "@/components/BackButton";
import { NETWORKS, normalizePhone, detectNetwork } from "@/lib/phone";
import {
  AlertCircleIcon,
  BackIcon,
  CheckCircleIcon,
  CheckIcon,
  LockIcon,
  PhoneIcon,
  XIcon,
} from "@/components/Icons";
import BrandLogo from "@/components/BrandLogo";

const PHONE_KEY = "softpos_phone";
const WAIT_LIMIT_MS = 190000;
const inputClass =
  "mt-1 w-full rounded-2xl border border-line bg-surface py-3 pl-11 pr-4 text-lg";
const networkColors = {
  mtn: "#FFCC00",
  vod: "#E60000",
  atl: "#0057B8",
};

function VendorBlock({ vendor }) {
  return (
    <div className="mb-6 flex items-center gap-3 xl:hidden">
      {vendor.logo ? (
        <img
          src={vendor.logo}
          alt=""
          className="h-14 w-14 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand text-xl font-bold text-on-brand">
          {vendor.name.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-muted">You are paying</p>
        <p className="truncate text-xl font-bold">{vendor.name}</p>
      </div>
    </div>
  );
}

export default function BuyerPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [view, setView] = useState("loading");
  const [vendor, setVendor] = useState(null);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [network, setNetwork] = useState("");
  const [payment, setPayment] = useState(null);
  const [testMode, setTestMode] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [completedAt, setCompletedAt] = useState("");

  const reference = payment?.reference;
  const parsedAmount = Math.round((Number(amount) || 0) * 100) / 100;
  const displayAmount = parsedAmount.toFixed(2);
  const showVendor = [
    "amount",
    "details",
    "sending",
    "pending",
    "success",
    "failed",
  ].includes(view);

  useEffect(() => {
    let active = true;

    async function loadVendor() {
      try {
        const saved = localStorage.getItem(PHONE_KEY);
        if (saved && active) {
          setPhone(saved);
          const clean = normalizePhone(saved);
          const detected = clean ? detectNetwork(clean) : null;
          if (detected) setNetwork(detected);
        }
      } catch {
        // Local storage may be unavailable in private browsing.
      }

      try {
        const res = await fetch(`/api/v/${encodeURIComponent(slug)}`, {
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.status === 404) {
          setView("missing");
          return;
        }
        if (!res.ok) {
          setError(data.error || "Could not load this vendor card.");
          return;
        }
        setVendor(data.vendor);
        setView("amount");
      } catch {
        if (active) setError("Could not reach the server. Check your connection.");
      }
    }

    if (slug) loadVendor();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (view !== "pending" || !reference) return;

    let active = true;
    const timeout = setTimeout(() => {
      if (!active) return;
      setMessage("No approval received. Check your phone for the prompt and try again.");
      setView("failed");
    }, WAIT_LIMIT_MS);

    async function checkPayment() {
      try {
        const res = await fetch(
          `/api/payments/${encodeURIComponent(reference)}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setMessage(data.error || "Lost track of this payment.");
          setView("failed");
          return;
        }
        if (data.payment.status !== "pending") {
          setPayment(data.payment);
          setMessage(data.payment.message || "");
          if (data.payment.status === "success") {
            setCompletedAt(new Date().toLocaleString());
            setView("success");
          } else {
            setView("failed");
          }
        }
      } catch {
        // Retry on the next polling interval.
      }
    }

    const interval = setInterval(checkPayment, 3000);
    return () => {
      active = false;
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [view, reference]);

  function onPhoneChange(value) {
    setPhone(value);
    const clean = normalizePhone(value);
    const detected = clean ? detectNetwork(clean) : null;
    setNetwork(detected || "");
  }

  async function pay(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setView("sending");

    try {
      const res = await fetch(`/api/v/${encodeURIComponent(slug)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parsedAmount, phone, network }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "The payment could not be started.");
        setView("details");
        return;
      }

      try {
        localStorage.setItem(PHONE_KEY, phone);
      } catch {
        // Local storage may be unavailable in private browsing.
      }
      setPayment(data.payment);
      setTestMode(data.testMode === true);
      setMessage(data.payment.message || "");
      if (data.payment.status === "success") {
        setCompletedAt(new Date().toLocaleString());
        setView("success");
      } else if (data.payment.status === "pending") {
        setView("pending");
      } else {
        setView("failed");
      }
    } catch {
      setError("Could not reach the server. Check your connection.");
      setView("details");
    }
  }

  function tryAgain() {
    setPayment(null);
    setMessage("");
    setError("");
    setView("details");
  }

  function makeAnotherPayment() {
    setAmount("");
    setPhone("");
    setNetwork("");
    setPayment(null);
    setTestMode(false);
    setMessage("");
    setError("");
    setCompletedAt("");
    setView("amount");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6 xl:max-w-6xl xl:px-12 xl:py-10">
      <header className="mb-8 flex items-center justify-between gap-3 border-b border-line pb-4 xl:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <BackButton variant="icon" fallbackHref="" label="Go back" />
          <BrandLogo className="w-28" />
        </div>
        <span className="flex items-center gap-1.5 text-sm text-muted">
          <LockIcon className="h-4 w-4" />
          Secure payment
        </span>
      </header>

      <header className="hidden xl:flex xl:items-center xl:justify-between xl:gap-3 xl:border-b xl:border-line xl:pb-8">
        <div className="flex min-w-0 items-center gap-3">
          <BackButton
            variant="icon"
            fallbackHref=""
            label="Go back"
            iconClassName="h-5 w-5"
          />
          <BrandLogo className="w-36" />
        </div>
        <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-bold text-muted">
          <LockIcon className="h-4 w-4 text-brand" />
          Secure payment
        </span>
      </header>

      <div className="xl:mt-10 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)] xl:items-start xl:gap-14">
        <aside className="hidden xl:block">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
            Secure checkout
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight">
            Pay with your MoMo.
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">
            Confirm the amount, choose your network and approve the payment on your
            phone. It only takes a moment.
          </p>

          <div className="mt-8 rounded-2xl border border-line bg-surface p-7 shadow-sm">
            {vendor && (
              <div className="flex items-center gap-4">
                {vendor.logo ? (
                  <img
                    src={vendor.logo}
                    alt=""
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-xl font-bold text-on-brand">
                    {vendor.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm text-muted">You are paying</p>
                  <p className="truncate text-xl font-bold">{vendor.name}</p>
                </div>
              </div>
            )}
            <div className="mt-6 border-t border-line pt-6">
              <p className="text-sm text-muted">Amount</p>
              <p className="mt-2 text-5xl font-bold tracking-tight">
                GH&#8373; {displayAmount}
              </p>
            </div>
            <p className="mt-6 flex items-center gap-2 border-t border-line pt-6 text-sm text-muted">
              <LockIcon className="h-4 w-4 text-brand" />
              Your payment is protected by your MoMo PIN.
            </p>
          </div>

          <ol className="mt-8 flex flex-col gap-4">
            {[
              "Enter the amount",
              "Choose your network",
              "Approve on your phone",
            ].map((step, index) => (
              <li key={step} className="flex items-center gap-3 text-sm text-muted">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-on-brand">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </aside>

        <div className="xl:rounded-2xl xl:border xl:border-line xl:bg-surface xl:p-10 xl:shadow-sm">
          {showVendor && vendor && <VendorBlock vendor={vendor} />}

      {view === "loading" && (
        <div className="flex flex-col gap-3">
          {error ? (
            <p className="text-danger">{error}</p>
          ) : (
            <p className="text-muted">Loading...</p>
          )}
        </div>
      )}

      {view === "missing" && (
        <div className="mt-8 flex flex-col items-center text-center">
          <AlertCircleIcon className="h-10 w-10 text-danger" />
          <h1 className="mt-4 text-xl font-bold">
            This vendor card isn&apos;t recognised.
          </h1>
          <p className="mt-2 text-muted">Check that you tapped the right card.</p>
        </div>
      )}

      {view === "amount" && vendor && (
        <section>
          <div className="rounded-2xl bg-soft p-5">
            <p className="text-sm text-muted">Amount</p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl text-muted">GH&#8373;</span>
              <span className="text-5xl font-bold">{amount || "0"}</span>
            </p>
          </div>
          <div className="mt-5">
            <Keypad value={amount} onChange={setAmount} />
          </div>
          <button
            type="button"
            onClick={() => {
              setError("");
              setView("details");
            }}
            disabled={parsedAmount < 1}
            className="mt-5 h-14 w-full rounded-2xl bg-brand font-bold text-on-brand disabled:bg-line disabled:text-muted"
          >
            Continue
          </button>
          <p className="mt-2 text-center text-sm text-muted">Minimum GH&#8373;1</p>
        </section>
      )}

      {view === "details" && vendor && (
        <section>
          <button
            type="button"
            onClick={() => {
              setError("");
              setView("amount");
            }}
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-brand"
          >
            <BackIcon className="h-5 w-5" />
            Edit amount
          </button>
          <div className="mb-5 rounded-2xl border border-line p-4">
            <p className="text-3xl font-bold">GH&#8373; {displayAmount}</p>
            <p className="mt-1 text-muted">to {vendor.name}</p>
          </div>

          <form onSubmit={pay} className="flex flex-col gap-5">
            <label className="block">
              <span className="font-bold">Your MoMo number</span>
              <span className="relative block">
                <PhoneIcon className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                <input
                  className={inputClass}
                  value={phone}
                  onChange={(event) => onPhoneChange(event.target.value)}
                  inputMode="tel"
                  placeholder="0241234567"
                  autoComplete="tel"
                />
              </span>
            </label>

            <div>
              <p className="font-bold">Network</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {Object.entries(NETWORKS).map(([key]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={network === key}
                    onClick={() => setNetwork(key)}
                    className={`relative flex min-h-14 items-center justify-center gap-2 rounded-2xl px-2 py-3 text-xs font-bold ${
                      network === key
                        ? "border-2 border-brand"
                        : "border border-line"
                    }`}
                  >
                    {network === key && (
                      <CheckIcon className="absolute right-1 top-1 h-3 w-3 text-brand" />
                    )}
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: networkColors[key] }}
                    />
                    {key === "mtn" ? "MTN" : key === "vod" ? "Telecel" : "AirtelTigo"}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-danger">{error}</p>}

            <button
              type="submit"
              disabled={!phone.trim() || !network}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-3 text-sm font-bold text-on-brand disabled:bg-line disabled:text-muted"
            >
              <LockIcon className="h-5 w-5 shrink-0" />
              <span>
                Pay GH&#8373; {displayAmount} to {vendor.name}
              </span>
            </button>
            <p className="-mt-3 text-sm text-muted">
              If your provider sends a prompt, approve it only on your phone. Never share
              your MoMo PIN with the vendor or enter it in SoftPos.
            </p>
          </form>
        </section>
      )}

      {view === "sending" && (
        <div className="flex flex-col items-center py-12 text-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand motion-reduce:animate-none" />
          <p className="mt-5 text-lg font-bold">Sending the request</p>
        </div>
      )}

      {view === "pending" && payment && vendor && (
        <section className="text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-soft text-brand">
            <PhoneIcon className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold">
            {testMode ? "Test payment pending" : "Approve on your phone"}
          </h1>
          <p className="mt-2 leading-relaxed text-muted">
            {testMode
              ? "This is a Paystack test transaction. No real money moves, and test keys may not trigger a live carrier prompt."
              : `A payment request for GH₵ ${Number(payment.amount).toFixed(2)} to ${vendor.name} was sent to your ${NETWORKS[payment.network]?.label || payment.network} number. Approve it only in the official mobile-money prompt.`}
          </p>
          {testMode && (
            <p className="mt-3 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-sm font-semibold text-ink">
              TEST MODE — never enter or share your MoMo PIN in SoftPos.
            </p>
          )}
          <ol className="mt-6 flex flex-col gap-3 text-left">
            {(testMode
              ? ["Check the test result shown here", "No real funds are moved"]
              : ["Look for the official MoMo prompt", "Approve on your phone", "Wait for confirmation"]
            ).map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-soft text-sm font-bold text-muted">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          {message && <p className="mt-4 text-sm text-muted">{message}</p>}
        </section>
      )}

      {view === "success" && payment && vendor && (
        <section className="flex flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-brand text-on-brand">
            <CheckCircleIcon className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">
            {testMode ? "Test payment approved" : "Payment complete"}
          </h1>
          <p className="mt-3 text-4xl font-bold">
            GH&#8373; {Number(payment.amount).toFixed(2)}
          </p>
          <p className="mt-1 text-muted">
            {testMode
              ? "Simulated by Paystack test mode — no money moved."
              : `Paid to ${vendor.name}`}
          </p>
          <p className="mt-4 text-sm text-muted">
            {completedAt || new Date().toLocaleString()}
          </p>
          <p className="mt-1 text-sm text-muted">
            Ref {String(payment.reference || "").slice(-8)}
          </p>
          <button
            type="button"
            onClick={makeAnotherPayment}
            className="mt-8 h-14 w-full rounded-2xl bg-brand font-bold text-on-brand"
          >
            Make another payment
          </button>
        </section>
      )}

      {view === "failed" && (
        <section className="flex flex-col items-center gap-5 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-danger text-danger">
            <XIcon className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold">Payment failed</h1>
          <p className="text-danger">
            {message || error || "The payment was not approved."}
          </p>
          <button
            type="button"
            onClick={tryAgain}
            className="h-14 w-full rounded-2xl bg-brand font-bold text-on-brand"
          >
            Try again
          </button>
        </section>
      )}
        </div>
      </div>
    </main>
  );
}

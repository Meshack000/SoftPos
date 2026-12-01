import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import { DesktopPageIntro, DesktopSidebar } from "@/components/Desktop";
import {
  BackIcon,
  CheckIcon,
  NfcIcon,
  PhoneIcon,
  ShieldIcon,
} from "@/components/Icons";

const STEPS = [
  {
    Icon: NfcIcon,
    title: "Tap the card",
    text: "A customer taps their phone on the vendor card to open the payment page.",
  },
  {
    Icon: PhoneIcon,
    title: "Enter the amount",
    text: "They choose their MoMo network and approve the payment on their phone.",
  },
  {
    Icon: ShieldIcon,
    title: "You get paid",
    text: "The payment lands in the vendor's MoMo account with a clear record.",
  },
];

function VendorPaySplash() {
  return (
    <div className="vendor-pay-splash" role="status" aria-label="Vendor Pay">
      <div className="vendor-pay-splash__content">
        <img
          src="/vendor-pay-mark.png"
          alt=""
          width="180"
          height="180"
          className="vendor-pay-splash__mark"
        />
        <img
          src="/vendor-pay-logo.png"
          alt="Vendor Pay"
          width="382"
          height="86"
          className="vendor-pay-splash__logo"
        />
        <p className="vendor-pay-splash__tagline">Payments, made simple</p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-8 xl:ml-[264px] xl:max-w-none xl:px-12 xl:py-10">
      <VendorPaySplash />
      <DesktopSidebar active="home" />
      <AppHeader />

      <DesktopPageIntro
        eyebrow="Vendor Pay for business"
        title="Get paid with a tap."
        description="Turn any NFC-enabled phone into a payment terminal. Set up vendors, write their cards and start taking MoMo payments in minutes."
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-4 py-2 text-sm font-bold text-brand">
          <CheckIcon className="h-4 w-4" />
          No card machine needed
        </span>
      </DesktopPageIntro>

      <section className="mt-16 xl:hidden">
        <h1 className="text-4xl font-bold leading-tight tracking-tight">
          Get paid with
          <br />
          a tap.
        </h1>
      </section>

      <nav
        className="mt-10 flex flex-col gap-3 xl:mt-12 xl:grid xl:grid-cols-2 xl:gap-7"
        aria-label="Choose a service"
      >
        <Link
          href="/terminal"
          className="flex items-center gap-4 rounded-ui border border-brand bg-brand p-5 text-white xl:relative xl:min-h-64 xl:flex-col xl:items-start xl:justify-between xl:rounded-2xl xl:p-8 xl:shadow-[0_18px_40px_rgba(10,107,61,0.18)] xl:transition-transform xl:hover:-translate-y-0.5"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/15 xl:h-16 xl:w-16">
            <PhoneIcon className="h-6 w-6 xl:h-8 xl:w-8" />
          </span>
          <span className="min-w-0 flex-1 xl:flex-none">
            <span className="block text-lg font-bold xl:text-3xl">
              Vendor sign in
            </span>
            <span className="mt-1 block text-sm font-normal text-white/80 xl:mt-3 xl:text-base xl:leading-relaxed">
              Sign in to manage your shop and your card link.
            </span>
          </span>
          <BackIcon className="h-5 w-5 shrink-0 rotate-180 xl:absolute xl:right-8 xl:top-8 xl:h-6 xl:w-6" />
        </Link>

        <Link
          href="/program"
          className="flex items-center gap-4 rounded-ui border border-line bg-white p-5 hover:bg-soft xl:relative xl:min-h-64 xl:flex-col xl:items-start xl:justify-between xl:rounded-2xl xl:p-8 xl:shadow-[0_18px_40px_rgba(31,35,40,0.06)] xl:transition-transform xl:hover:-translate-y-0.5"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-soft text-brand xl:h-16 xl:w-16">
            <NfcIcon className="h-6 w-6 xl:h-8 xl:w-8" />
          </span>
          <span className="min-w-0 flex-1 text-lg font-bold xl:flex-none xl:text-3xl">
            Set up a vendor card
          </span>
          <BackIcon className="h-5 w-5 shrink-0 rotate-180 text-muted xl:absolute xl:right-8 xl:top-8 xl:h-6 xl:w-6" />
        </Link>
      </nav>

      <section className="hidden xl:mt-12 xl:grid xl:grid-cols-3 xl:gap-6">
        {STEPS.map(({ Icon, title, text }, index) => (
          <div key={title} className="rounded-2xl border border-line bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-soft text-brand">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold text-line">0{index + 1}</span>
            </div>
            <h2 className="mt-5 text-lg font-bold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

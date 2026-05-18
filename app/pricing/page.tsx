import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import GetStartedButton from "./pricing-buttons";

const STARTER_FEATURES = [
  "1 law firm monitored",
  "Weekly AI visibility checks",
  "ChatGPT monitoring",
  "Weekly email reports",
  "Competitor intelligence",
  "Email support",
];

const AGENCY_FEATURES = [
  "Up to 5 law firms monitored",
  "Weekly AI visibility checks",
  "ChatGPT monitoring",
  "Weekly email reports",
  "Competitor intelligence",
  "Priority support",
];

export default async function PricingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const authed = !!user;

  return (
    <main className="min-h-screen bg-white">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            ImmigrationVisible
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/pricing" className="text-white">
              Pricing
            </Link>
            {authed ? (
              <Link
                href="/dashboard"
                className="rounded-md bg-amber px-4 py-2 font-medium text-navy hover:bg-amber/90"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="text-slate-200 hover:text-white"
                >
                  Log in
                </Link>
                <Link
                  href="/auth/signup"
                  className="rounded-md bg-amber px-4 py-2 font-medium text-navy hover:bg-amber/90"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </nav>
        </div>

        <section className="mx-auto max-w-3xl px-6 py-16 text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Simple, transparent pricing
          </h1>
          <p className="mt-4 text-slate-300">
            Monitor your AI visibility and outrank your competition.
          </p>
        </section>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid gap-8 md:grid-cols-2">
          <PlanCard
            name="Starter"
            price="$99"
            description="For solo immigration attorneys."
            features={STARTER_FEATURES}
            plan="starter"
            authed={authed}
          />
          <PlanCard
            name="Agency"
            price="$299"
            description="For firms managing multiple practices."
            features={AGENCY_FEATURES}
            plan="agency"
            authed={authed}
          />
        </div>

        <p className="mt-10 text-center text-sm text-slate-600">
          All plans include a 14-day free trial. No credit card required to
          start.
        </p>
      </section>
    </main>
  );
}

function PlanCard({
  name,
  price,
  description,
  features,
  plan,
  authed,
}: {
  name: string;
  price: string;
  description: string;
  features: string[];
  plan: "starter" | "agency";
  authed: boolean;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h2 className="text-xl font-semibold text-navy">{name}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <p className="mt-6 text-4xl font-bold text-navy">
        {price}
        <span className="text-base font-medium text-slate-500">/month</span>
      </p>

      <ul className="mt-6 space-y-3 text-sm text-slate-700">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <Check />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <GetStartedButton plan={plan} authed={authed} />
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="mt-0.5 h-4 w-4 shrink-0 text-green-600"
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 010 1.4l-7 7a1 1 0 01-1.4 0l-3.3-3.3a1 1 0 011.4-1.4L9 11.6l6.3-6.3a1 1 0 011.4 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

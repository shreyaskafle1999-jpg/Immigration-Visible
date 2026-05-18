import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";
import { updateFirm } from "./actions";
import TestEmailButton from "./test-email-button";
import ManageBillingButton from "./manage-billing-button";
import NoticeToast from "./notice-toast";

type Firm = {
  id: string;
  firm_name: string;
  city: string;
  state: string;
  website_url: string | null;
  plan: string | null;
  stripe_customer_id: string | null;
};

function planLabel(plan: string | null): string {
  if (!plan) return "Trial";
  const lc = plan.toLowerCase();
  if (lc === "starter") return "Starter";
  if (lc === "agency") return "Agency";
  return "Trial";
}

function planBadgeClass(plan: string | null): string {
  const label = planLabel(plan);
  if (label === "Starter") return "bg-blue-100 text-blue-800 border-blue-200";
  if (label === "Agency") return "bg-purple-100 text-purple-800 border-purple-200";
  return "bg-amber/20 text-amber-900 border-amber/40";
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: { error?: string; notice?: string };
}) {
  const supabase = createClient();
  const { data: firm } = await supabase
    .from("firms")
    .select(
      "id, firm_name, city, state, website_url, plan, stripe_customer_id",
    )
    .maybeSingle<Firm>();

  if (!firm) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-navy">Settings</h1>
        <p className="mt-4 text-slate-600">
          We couldn&apos;t find a firm linked to your account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <header>
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Settings</h1>
        <p className="mt-1 text-slate-600">
          Update your firm details and manage your account.
        </p>
      </header>

      <NoticeToast notice={searchParams.notice} error={searchParams.error} />
      {searchParams.error && (
        <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {searchParams.error}
        </p>
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-navy">Firm details</h2>
        <form action={updateFirm} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="firm_name"
              className="block text-sm font-medium text-slate-700"
            >
              Firm name
            </label>
            <input
              id="firm_name"
              name="firm_name"
              type="text"
              required
              defaultValue={firm.firm_name}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="city"
                className="block text-sm font-medium text-slate-700"
              >
                City
              </label>
              <input
                id="city"
                name="city"
                type="text"
                required
                defaultValue={firm.city}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
              />
            </div>
            <div>
              <label
                htmlFor="state"
                className="block text-sm font-medium text-slate-700"
              >
                State
              </label>
              <input
                id="state"
                name="state"
                type="text"
                required
                maxLength={2}
                defaultValue={firm.state}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 uppercase shadow-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="website_url"
              className="block text-sm font-medium text-slate-700"
            >
              Website
            </label>
            <input
              id="website_url"
              name="website_url"
              type="url"
              placeholder="https://example.com"
              defaultValue={firm.website_url ?? ""}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
            />
          </div>
          <div className="pt-2">
            <button
              type="submit"
              className="rounded-md bg-amber px-5 py-2 font-semibold text-navy shadow-sm hover:bg-amber/90"
            >
              Save changes
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-navy">Plan & billing</h2>
        <div className="mt-3 flex items-center gap-3">
          <span
            className={`rounded-full border px-3 py-0.5 text-xs font-medium ${planBadgeClass(
              firm.plan,
            )}`}
          >
            {planLabel(firm.plan)}
          </span>
          <span className="text-sm text-slate-600">Current plan</span>
        </div>
        <div className="mt-5">
          <ManageBillingButton disabled={!firm.stripe_customer_id} />
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-navy">Email reports</h2>
        <p className="mt-2 text-sm text-slate-600">
          Send yourself a copy of this week&apos;s report to preview what your
          inbox will look like.
        </p>
        <div className="mt-4">
          <TestEmailButton />
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-navy">Account</h2>
        <form action={logout} className="mt-4">
          <button
            type="submit"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </form>
      </section>
    </div>
  );
}

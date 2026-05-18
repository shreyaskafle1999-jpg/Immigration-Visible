import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import SetupClient from "./setup-client";

type Firm = {
  id: string;
  firm_name: string;
  attorney_name: string | null;
  city: string;
  state: string;
};

export default async function SetupPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/login");
  }

  let { data: firm } = await supabase
    .from("firms")
    .select("id, firm_name, attorney_name, city, state")
    .eq("owner_id", user.id)
    .maybeSingle<Firm>();

  // Backfill from auth user_metadata if the firm row is missing for any reason
  // (signup race, legacy account from before this fix, etc.).
  if (!firm) {
    const meta = (user.user_metadata ?? {}) as {
      firm_name?: string;
      attorney_name?: string;
      city?: string;
      state?: string;
    };
    if (meta.firm_name && meta.city && meta.state) {
      const admin = createAdminClient();
      await admin.from("firms").insert({
        owner_id: user.id,
        firm_name: meta.firm_name,
        attorney_name: meta.attorney_name ?? null,
        city: meta.city,
        state: meta.state,
      });
      const { data: created } = await supabase
        .from("firms")
        .select("id, firm_name, attorney_name, city, state")
        .eq("owner_id", user.id)
        .maybeSingle<Firm>();
      firm = created ?? null;
    }
  }

  if (!firm) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-navy">Setup</h1>
        <p className="mt-4 text-slate-600">
          We couldn&apos;t find a firm linked to your account. Please contact
          support.
        </p>
      </div>
    );
  }

  // Order by id (UUID) for a stable display order without depending on a
  // timestamp column that may not exist in all environments.
  const { data: existingPrompts } = await supabase
    .from("prompts")
    .select("id, prompt_text")
    .eq("firm_id", firm.id)
    .order("id", { ascending: true });

  return <SetupClient firm={firm} initialPrompts={existingPrompts ?? []} />;
}

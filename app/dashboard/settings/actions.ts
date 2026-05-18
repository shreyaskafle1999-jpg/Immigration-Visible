"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function updateFirm(formData: FormData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/login");
  }

  const firm_name = String(formData.get("firm_name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const state = String(formData.get("state") ?? "").trim().toUpperCase();
  const website_url = String(formData.get("website_url") ?? "").trim() || null;

  if (!firm_name || !city || !state) {
    redirect(
      `/dashboard/settings?error=${encodeURIComponent(
        "Firm name, city, and state are required.",
      )}`,
    );
  }

  const { error } = await supabase
    .from("firms")
    .update({ firm_name, city, state, website_url })
    .eq("owner_id", user.id);

  if (error) {
    redirect(
      `/dashboard/settings?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  redirect("/dashboard/settings?notice=saved");
}

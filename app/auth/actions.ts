"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function login(formData: FormData) {
  const supabase = createClient();

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/auth/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard");
}

export async function signup(formData: FormData) {
  const supabase = createClient();

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const attorney_name = String(formData.get("attorney_name") ?? "");
  const firm_name = String(formData.get("firm_name") ?? "");
  const city = String(formData.get("city") ?? "");
  const state = String(formData.get("state") ?? "");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { attorney_name, firm_name, city, state },
    },
  });

  if (error) {
    redirect(`/auth/signup?error=${encodeURIComponent(error.message)}`);
  }

  const userId = data.user?.id;
  if (!userId) {
    redirect(
      `/auth/signup?error=${encodeURIComponent("Signup did not return a user.")}`,
    );
  }

  // Use service-role admin client so the firm insert succeeds even when no
  // session cookie has been established yet (e.g., email confirmation enabled).
  const admin = createAdminClient();
  const { error: firmError } = await admin.from("firms").insert({
    owner_id: userId,
    firm_name,
    attorney_name,
    city,
    state,
  });

  if (firmError) {
    redirect(`/auth/signup?error=${encodeURIComponent(firmError.message)}`);
  }

  // If Supabase didn't issue a session (email confirmation required), send
  // the user to login with a notice instead of /dashboard, where they'd just
  // be redirected back to login.
  if (!data.session) {
    redirect("/auth/login?notice=check_email");
  }

  redirect("/dashboard/setup");
}

export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/");
}

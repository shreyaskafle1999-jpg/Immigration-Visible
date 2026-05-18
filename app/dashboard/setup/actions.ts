"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type EditedPrompt = { id: string; prompt_text: string };

export async function savePromptsAndStart(prompts: EditedPrompt[]) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/login");
  }

  for (const p of prompts) {
    const text = p.prompt_text.trim();
    if (!text) continue;
    await supabase
      .from("prompts")
      .update({ prompt_text: text })
      .eq("id", p.id);
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runMonitoringForFirm } from "@/lib/monitoring/run";
import { computeAccess } from "@/lib/billing/access";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { firm_id?: string };
  const firmId = body.firm_id;
  if (!firmId) {
    return NextResponse.json({ error: "firm_id is required" }, { status: 400 });
  }

  const { data: firm, error: firmError } = await supabase
    .from("firms")
    .select("id, firm_name, owner_id, plan, trial_ends_at")
    .eq("id", firmId)
    .maybeSingle();
  if (firmError || !firm) {
    return NextResponse.json({ error: "Firm not found" }, { status: 404 });
  }
  if (firm.owner_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const access = computeAccess({
    plan: firm.plan,
    trial_ends_at: firm.trial_ends_at,
  });
  if (!access.canRun) {
    return NextResponse.json(
      {
        error:
          access.status === "trial_expired"
            ? "Your free trial has ended. Upgrade to keep monitoring."
            : "Your subscription is no longer active. Upgrade to keep monitoring.",
      },
      { status: 402 },
    );
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openaiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured." },
      { status: 500 },
    );
  }

  try {
    const result = await runMonitoringForFirm(
      supabase,
      { id: firm.id, firm_name: firm.firm_name },
      openaiKey,
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

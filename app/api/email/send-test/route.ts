import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  renderWeeklyReportHtml,
  renderWeeklyReportSubject,
} from "@/lib/email/weekly-report";
import { sendEmail } from "@/lib/email/send";

export const dynamic = "force-dynamic";

type Firm = {
  id: string;
  firm_name: string;
  owner_id: string;
};

type WeeklyReport = {
  week_start: string;
  chatgpt_mention_rate: number | null;
  total_prompts_checked: number | null;
  total_mentions: number | null;
  top_competitors: Array<{ name: string; count: number }> | null;
};

export async function POST() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!user.email) {
    return NextResponse.json(
      { error: "No email on file for your account." },
      { status: 400 },
    );
  }

  const { data: firm } = await supabase
    .from("firms")
    .select("id, firm_name, owner_id")
    .eq("owner_id", user.id)
    .maybeSingle<Firm>();
  if (!firm) {
    return NextResponse.json({ error: "Firm not found." }, { status: 404 });
  }

  // Pull the two most recent reports — newest for the email, second for trend.
  const { data: reports } = await supabase
    .from("weekly_reports")
    .select(
      "week_start, chatgpt_mention_rate, total_prompts_checked, total_mentions, top_competitors",
    )
    .eq("firm_id", firm.id)
    .order("week_start", { ascending: false })
    .limit(2);
  const latest = (reports?.[0] ?? null) as WeeklyReport | null;
  const previous = (reports?.[1] ?? null) as WeeklyReport | null;

  if (!latest) {
    return NextResponse.json(
      {
        error:
          "No report data yet. Run a monitoring check first, then try again.",
      },
      { status: 400 },
    );
  }

  // Build the missed-prompts list from the latest monitoring results.
  const { data: prompts } = await supabase
    .from("prompts")
    .select("id, prompt_text")
    .eq("firm_id", firm.id);
  const { data: results } = await supabase
    .from("monitoring_results")
    .select("prompt_id, firm_mentioned, checked_at")
    .eq("firm_id", firm.id)
    .eq("ai_platform", "chatgpt")
    .order("checked_at", { ascending: false });
  const latestByPrompt = new Map<
    string,
    { firm_mentioned: boolean | null }
  >();
  for (const r of results ?? []) {
    if (!latestByPrompt.has(r.prompt_id)) {
      latestByPrompt.set(r.prompt_id, { firm_mentioned: r.firm_mentioned });
    }
  }
  const missedPrompts = (prompts ?? [])
    .filter((p) => latestByPrompt.get(p.id)?.firm_mentioned === false)
    .map((p) => ({ prompt_text: p.prompt_text }));

  const score = Math.round((latest.chatgpt_mention_rate ?? 0) * 100);
  const trendDelta =
    latest.chatgpt_mention_rate != null && previous?.chatgpt_mention_rate != null
      ? Math.round(
          (latest.chatgpt_mention_rate - previous.chatgpt_mention_rate) * 100,
        )
      : null;

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  try {
    await sendEmail({
      to: user.email,
      subject: renderWeeklyReportSubject(firm.firm_name, latest.week_start),
      html: renderWeeklyReportHtml({
        firmName: firm.firm_name,
        weekStart: latest.week_start,
        score,
        totalMentions: latest.total_mentions ?? 0,
        totalPrompts: latest.total_prompts_checked ?? 0,
        trendDelta,
        topCompetitors: latest.top_competitors ?? [],
        missedPrompts,
        dashboardUrl: `${appUrl}/dashboard`,
      }),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : String(e) },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, sent_to: user.email });
}

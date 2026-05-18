import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runMonitoringForFirm } from "@/lib/monitoring/run";
import {
  renderWeeklyReportHtml,
  renderWeeklyReportSubject,
} from "@/lib/email/weekly-report";
import { sendEmail } from "@/lib/email/send";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

type FirmRow = {
  id: string;
  firm_name: string;
  owner_id: string;
  plan: string | null;
};

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 500 },
    );
  }
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (!openaiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured." },
      { status: 500 },
    );
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  const admin = createAdminClient();

  // Active firms: anything that isn't explicitly paused.
  const { data: firmsRaw, error: firmsError } = await admin
    .from("firms")
    .select("id, firm_name, owner_id, plan")
    .or("plan.is.null,plan.neq.paused");
  if (firmsError) {
    return NextResponse.json({ error: firmsError.message }, { status: 500 });
  }
  const firms = (firmsRaw ?? []) as FirmRow[];

  const summary: Array<{
    firm_id: string;
    firm_name: string;
    ok: boolean;
    error?: string;
  }> = [];

  for (const firm of firms) {
    try {
      // Look up the previous report BEFORE we insert the new one.
      const { data: previousReport } = await admin
        .from("weekly_reports")
        .select("chatgpt_mention_rate")
        .eq("firm_id", firm.id)
        .order("week_start", { ascending: false })
        .limit(1)
        .maybeSingle<{ chatgpt_mention_rate: number | null }>();

      const result = await runMonitoringForFirm(
        admin,
        { id: firm.id, firm_name: firm.firm_name },
        openaiKey,
      );

      const trendDelta =
        previousReport?.chatgpt_mention_rate != null
          ? Math.round(
              (result.chatgpt_mention_rate -
                previousReport.chatgpt_mention_rate) *
                100,
            )
          : null;

      const { data: userResp } = await admin.auth.admin.getUserById(
        firm.owner_id,
      );
      const email = userResp?.user?.email;
      if (!email) {
        summary.push({
          firm_id: firm.id,
          firm_name: firm.firm_name,
          ok: false,
          error: "No email on file for firm owner.",
        });
        continue;
      }

      const score = Math.round(result.chatgpt_mention_rate * 100);
      const html = renderWeeklyReportHtml({
        firmName: firm.firm_name,
        weekStart: result.week_start,
        score,
        totalMentions: result.chatgpt_mentions,
        totalPrompts: result.total_prompts_checked,
        trendDelta,
        topCompetitors: result.top_competitors,
        missedPrompts: result.missed_prompts,
        dashboardUrl: `${appUrl}/dashboard`,
      });
      const subject = renderWeeklyReportSubject(firm.firm_name, result.week_start);

      await sendEmail({ to: email, subject, html });
      summary.push({ firm_id: firm.id, firm_name: firm.firm_name, ok: true });
    } catch (e) {
      summary.push({
        firm_id: firm.id,
        firm_name: firm.firm_name,
        ok: false,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  return NextResponse.json({
    ok: true,
    firms_processed: firms.length,
    results: summary,
  });
}

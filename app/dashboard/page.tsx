import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { computeAccess } from "@/lib/billing/access";
import DashboardClient from "./dashboard-client";

type Firm = {
  id: string;
  firm_name: string;
  city: string;
  state: string;
  plan: string | null;
  trial_ends_at: string | null;
};

type WeeklyReport = {
  id: string;
  week_start: string;
  chatgpt_mention_rate: number | null;
  total_prompts_checked: number | null;
  total_mentions: number | null;
  top_competitors: Array<{ name: string; count: number }> | null;
};

type Prompt = { id: string; prompt_text: string };

type MonitoringResult = {
  prompt_id: string;
  firm_mentioned: boolean | null;
  full_response: string | null;
  checked_at: string | null;
};

export type LatestPromptResult = {
  prompt_id: string;
  prompt_text: string;
  firm_mentioned: boolean;
  full_response: string;
};

export default async function DashboardPage() {
  const supabase = createClient();

  const { data: firm } = await supabase
    .from("firms")
    .select("id, firm_name, city, state, plan, trial_ends_at")
    .maybeSingle<Firm>();

  if (!firm) {
    return (
      <div>
        <h1 className="text-3xl font-bold text-navy">Dashboard</h1>
        <p className="mt-4 text-slate-600">
          We couldn&apos;t find a firm linked to your account.{" "}
          <Link href="/dashboard/setup" className="underline text-navy">
            Go to setup
          </Link>
          .
        </p>
      </div>
    );
  }

  const { data: promptsRaw } = await supabase
    .from("prompts")
    .select("id, prompt_text")
    .eq("firm_id", firm.id)
    .order("id", { ascending: true });
  const prompts: Prompt[] = promptsRaw ?? [];

  const { data: historyRaw } = await supabase
    .from("weekly_reports")
    .select(
      "id, week_start, chatgpt_mention_rate, total_prompts_checked, total_mentions, top_competitors",
    )
    .eq("firm_id", firm.id)
    .order("week_start", { ascending: false })
    .limit(8);
  const history: WeeklyReport[] = (historyRaw ?? []) as WeeklyReport[];
  const latestReport = history[0] ?? null;
  const previousReport = history[1] ?? null;

  const { data: resultsRaw } = await supabase
    .from("monitoring_results")
    .select("prompt_id, firm_mentioned, full_response, checked_at")
    .eq("firm_id", firm.id)
    .eq("ai_platform", "chatgpt")
    .order("checked_at", { ascending: false });
  const allResults: MonitoringResult[] = (resultsRaw ?? []) as MonitoringResult[];

  // Dedupe to the latest result per prompt.
  const latestByPrompt = new Map<string, MonitoringResult>();
  for (const r of allResults) {
    if (!latestByPrompt.has(r.prompt_id)) {
      latestByPrompt.set(r.prompt_id, r);
    }
  }
  const promptResults: LatestPromptResult[] = prompts.map((p) => {
    const r = latestByPrompt.get(p.id);
    return {
      prompt_id: p.id,
      prompt_text: p.prompt_text,
      firm_mentioned: r?.firm_mentioned ?? false,
      full_response: r?.full_response ?? "",
    };
  });

  const lastCheckedAt =
    allResults[0]?.checked_at ?? latestReport?.week_start ?? null;

  const access = computeAccess({
    plan: firm.plan,
    trial_ends_at: firm.trial_ends_at,
  });

  return (
    <DashboardClient
      firm={firm}
      promptCount={prompts.length}
      latestReport={latestReport}
      previousReport={previousReport}
      history={[...history].reverse()}
      promptResults={promptResults}
      lastCheckedAt={lastCheckedAt}
      access={access}
    />
  );
}

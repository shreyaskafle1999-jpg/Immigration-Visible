import OpenAI from "openai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkMention, extractCompetitors } from "@/lib/monitoring/helpers";

const SYSTEM_PROMPT =
  "You are a helpful assistant. Answer the user's question about finding immigration legal help. Give a real helpful answer with specific attorney recommendations if you know of any in that area.";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function getWeekStart(d: Date = new Date()): string {
  const date = new Date(d);
  const day = date.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + diff);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString().slice(0, 10);
}

export type MissedPrompt = { prompt_id: string; prompt_text: string };

export type RunResult = {
  total_prompts_checked: number;
  chatgpt_mentions: number;
  chatgpt_mention_rate: number;
  top_competitors: Array<{ name: string; count: number }>;
  missed_prompts: MissedPrompt[];
  errors: string[];
  week_start: string;
};

async function askChatGPT(client: OpenAI, prompt: string): Promise<string> {
  const res = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
  });
  return res.choices[0]?.message?.content ?? "";
}

export async function runMonitoringForFirm(
  supabase: SupabaseClient,
  firm: { id: string; firm_name: string },
  openaiKey: string,
): Promise<RunResult> {
  const { data: promptsRaw, error: promptsError } = await supabase
    .from("prompts")
    .select("id, prompt_text")
    .eq("firm_id", firm.id);
  if (promptsError) throw new Error(promptsError.message);
  const prompts = (promptsRaw ?? []) as Array<{
    id: string;
    prompt_text: string;
  }>;
  if (prompts.length === 0) {
    throw new Error("No prompts found for this firm.");
  }

  const openai = new OpenAI({ apiKey: openaiKey });

  let chatgptMentions = 0;
  const competitorCounts = new Map<string, number>();
  const missed: MissedPrompt[] = [];
  const errors: string[] = [];

  for (const p of prompts) {
    try {
      const text = await askChatGPT(openai, p.prompt_text);
      const mentioned = checkMention(text, firm.firm_name);
      const competitors = extractCompetitors(text);
      if (mentioned) {
        chatgptMentions++;
      } else {
        missed.push({ prompt_id: p.id, prompt_text: p.prompt_text });
      }
      for (const c of competitors) {
        competitorCounts.set(c, (competitorCounts.get(c) ?? 0) + 1);
      }
      await supabase.from("monitoring_results").insert({
        firm_id: firm.id,
        prompt_id: p.id,
        ai_platform: "chatgpt",
        full_response: text,
        firm_mentioned: mentioned,
        competitors_mentioned: competitors,
      });
    } catch (e) {
      errors.push(
        `ChatGPT failed for prompt ${p.id}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
    await sleep(1000);
  }

  const total = prompts.length;
  const topCompetitors = Array.from(competitorCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const chatgpt_mention_rate = total > 0 ? chatgptMentions / total : 0;
  const week_start = getWeekStart();

  const { error: reportError } = await supabase.from("weekly_reports").insert({
    firm_id: firm.id,
    week_start,
    chatgpt_mention_rate,
    total_prompts_checked: total,
    total_mentions: chatgptMentions,
    top_competitors: topCompetitors,
  });
  if (reportError) {
    errors.push(`Weekly report insert failed: ${reportError.message}`);
  }

  return {
    total_prompts_checked: total,
    chatgpt_mentions: chatgptMentions,
    chatgpt_mention_rate,
    top_competitors: topCompetitors,
    missed_prompts: missed,
    errors,
    week_start,
  };
}

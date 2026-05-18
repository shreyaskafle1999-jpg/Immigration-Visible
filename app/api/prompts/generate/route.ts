import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const CLAUDE_MODEL = "claude-sonnet-4-5";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

function buildSystemPrompt(city: string, state: string) {
  return `You are an expert in immigration law and how people search for immigration attorneys online. Generate exactly 20 search prompts that potential immigration clients would type into ChatGPT when looking for an immigration attorney in ${city}, ${state}.

Cover these categories:
- General immigration attorney searches (4 prompts) for example: best immigration lawyer in Austin TX
- Specific visa and case types: H1B, green card, family petition, asylum, DACA, citizenship, deportation defense (8 prompts)
- Situation based searches like what to do if visa expired or need help with deportation (4 prompts)
- Best and top rated searches that compare attorneys (4 prompts)

Return ONLY a valid JSON array of exactly 20 strings. No other text. No markdown. No backticks. Just the raw JSON array.`;
}

function extractJsonArray(text: string): string[] | null {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed) && parsed.every((p) => typeof p === "string")) {
      return parsed;
    }
  } catch {
    // fall through
  }
  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    try {
      const parsed = JSON.parse(trimmed.slice(start, end + 1));
      if (Array.isArray(parsed) && parsed.every((p) => typeof p === "string")) {
        return parsed;
      }
    } catch {
      // fall through
    }
  }
  return null;
}

export async function POST() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: firm, error: firmError } = await supabase
    .from("firms")
    .select("id, city, state")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (firmError || !firm) {
    return NextResponse.json({ error: "Firm not found" }, { status: 404 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured." },
      { status: 500 },
    );
  }

  const systemPrompt = buildSystemPrompt(firm.city, firm.state);

  const claudeRes = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content:
            "Generate the 20 search prompts now. Return only the JSON array.",
        },
      ],
    }),
  });

  if (!claudeRes.ok) {
    const errText = await claudeRes.text();
    return NextResponse.json(
      { error: `Claude API error: ${claudeRes.status} ${errText}` },
      { status: 502 },
    );
  }

  const claudeJson = (await claudeRes.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };

  const text = claudeJson.content?.find((c) => c.type === "text")?.text ?? "";
  const prompts = extractJsonArray(text);

  if (!prompts || prompts.length === 0) {
    return NextResponse.json(
      { error: "Could not parse prompts from Claude response.", raw: text },
      { status: 502 },
    );
  }

  await supabase.from("prompts").delete().eq("firm_id", firm.id);

  const rows = prompts.map((prompt_text) => ({
    firm_id: firm.id,
    prompt_text,
  }));

  // Postgres returns the inserted rows in the same order as the VALUES list,
  // which matches Claude's intended order — no ORDER BY needed.
  const { data: inserted, error: insertError } = await supabase
    .from("prompts")
    .insert(rows)
    .select("id, prompt_text");

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ prompts: inserted });
}

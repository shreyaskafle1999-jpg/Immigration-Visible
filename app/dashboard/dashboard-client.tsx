"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { LatestPromptResult } from "./page";
import type { Access } from "@/lib/billing/access";
import Spinner from "@/components/spinner";
import { useToast } from "@/components/toaster";

type Firm = {
  id: string;
  firm_name: string;
  city: string;
  state: string;
  plan: string | null;
};

type WeeklyReport = {
  id: string;
  week_start: string;
  chatgpt_mention_rate: number | null;
  total_prompts_checked: number | null;
  total_mentions: number | null;
  top_competitors: Array<{ name: string; count: number }> | null;
};

function planLabel(plan: string | null): string {
  if (!plan) return "Trial";
  const lc = plan.toLowerCase();
  if (lc === "starter") return "Starter";
  if (lc === "agency") return "Agency";
  return "Trial";
}

function planBadgeClass(plan: string | null): string {
  const label = planLabel(plan);
  if (label === "Starter") return "bg-blue-100 text-blue-800 border-blue-200";
  if (label === "Agency") return "bg-purple-100 text-purple-800 border-purple-200";
  return "bg-amber/20 text-amber-900 border-amber/40";
}

function scoreBucket(score: number): {
  label: string;
  text: string;
  bg: string;
  bar: string;
} {
  if (score <= 30)
    return {
      label: "Critical",
      text: "text-red-700",
      bg: "bg-red-50 border-red-200",
      bar: "bg-red-500",
    };
  if (score <= 60)
    return {
      label: "Needs Work",
      text: "text-yellow-700",
      bg: "bg-yellow-50 border-yellow-200",
      bar: "bg-yellow-500",
    };
  if (score <= 80)
    return {
      label: "Good",
      text: "text-blue-700",
      bg: "bg-blue-50 border-blue-200",
      bar: "bg-blue-500",
    };
  return {
    label: "Excellent",
    text: "text-green-700",
    bg: "bg-green-50 border-green-200",
    bar: "bg-green-500",
  };
}

function formatRate(rate: number | null | undefined): string {
  if (rate == null) return "—";
  return `${Math.round(rate * 100)}%`;
}

function formatDate(date: string | null): string {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function DashboardClient({
  firm,
  promptCount,
  latestReport,
  previousReport,
  history,
  promptResults,
  lastCheckedAt,
  access,
}: {
  firm: Firm;
  promptCount: number;
  latestReport: WeeklyReport | null;
  previousReport: WeeklyReport | null;
  history: WeeklyReport[];
  promptResults: LatestPromptResult[];
  lastCheckedAt: string | null;
  access: Access;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const upgraded = searchParams.get("upgraded") === "true";
  const { toast } = useToast();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  async function runCheck() {
    setRunning(true);
    setError(null);
    toast({ kind: "info", text: "Monitoring check started." });
    try {
      const res = await fetch("/api/monitor/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firm_id: firm.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.error ?? `Run failed (${res.status})`;
        setError(msg);
        toast({ kind: "error", text: msg });
        return;
      }
      toast({ kind: "success", text: "Monitoring check complete." });
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error.";
      setError(msg);
      toast({ kind: "error", text: msg });
    } finally {
      setRunning(false);
    }
  }

  function toggleExpanded(id: string) {
    setExpanded((curr) => {
      const next = new Set(curr);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const chatgptRate = latestReport?.chatgpt_mention_rate ?? null;
  const score = chatgptRate != null ? Math.round(chatgptRate * 100) : 0;
  const bucket = scoreBucket(score);
  const totalMentions = latestReport?.total_mentions ?? 0;
  const totalPrompts = latestReport?.total_prompts_checked ?? promptCount;

  let trend: { delta: number; up: boolean } | null = null;
  if (
    latestReport?.chatgpt_mention_rate != null &&
    previousReport?.chatgpt_mention_rate != null
  ) {
    const delta = Math.round(
      (latestReport.chatgpt_mention_rate -
        previousReport.chatgpt_mention_rate) *
        100,
    );
    trend = { delta: Math.abs(delta), up: delta >= 0 };
  }

  const topCompetitors = (latestReport?.top_competitors ?? []).slice(0, 5);

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-navy sm:text-3xl">
              {firm.firm_name}
            </h1>
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-medium ${planBadgeClass(
                firm.plan,
              )}`}
            >
              {planLabel(firm.plan)}
            </span>
          </div>
          <p className="mt-1 text-slate-600">
            {firm.city}, {firm.state}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Last checked: {formatDate(lastCheckedAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <Link
            href="/dashboard/setup"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Configure Monitoring
          </Link>
          <button
            type="button"
            onClick={runCheck}
            disabled={running || promptCount === 0 || !access.canRun}
            className="rounded-md bg-amber px-4 py-2 text-sm font-semibold text-navy shadow-sm hover:bg-amber/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? "Running..." : "Run Check Now"}
          </button>
        </div>
      </section>

      {upgraded && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          Welcome! Your subscription is active.
        </div>
      )}

      {access.status === "trial" && access.trialDaysLeft != null && (
        <div className="flex flex-col gap-2 rounded-md border border-amber/40 bg-amber/10 p-3 text-sm text-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <span>
            You have <strong>{access.trialDaysLeft}</strong> day
            {access.trialDaysLeft === 1 ? "" : "s"} left in your free trial.
            Upgrade to keep monitoring after your trial ends.
          </span>
          <Link
            href="/pricing"
            className="self-start rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 sm:self-auto"
          >
            View plans
          </Link>
        </div>
      )}

      {(access.status === "trial_expired" || access.status === "expired") && (
        <div className="flex flex-col gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {access.status === "trial_expired"
              ? "Your free trial has ended. Upgrade to keep running monitoring checks."
              : "Your subscription is no longer active. Upgrade to keep running monitoring checks."}
          </span>
          <Link
            href="/pricing"
            className="self-start rounded-md bg-amber px-3 py-1.5 text-xs font-semibold text-navy hover:bg-amber/90 sm:self-auto"
          >
            Upgrade
          </Link>
        </div>
      )}

      {promptCount === 0 && (
        <p className="rounded-md border border-amber/40 bg-amber/10 p-3 text-sm text-slate-700">
          You don&apos;t have any monitoring prompts yet.{" "}
          <Link href="/dashboard/setup" className="font-medium underline">
            Generate them in setup
          </Link>{" "}
          to enable checks.
        </p>
      )}

      {running && (
        <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <Spinner />
          <p className="text-slate-700">
            Checking {promptCount} prompts on ChatGPT... this takes about a
            minute.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* METRICS ROW */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="ChatGPT Visibility"
          value={formatRate(chatgptRate)}
          accent={chatgptRate != null ? bucket.text : ""}
        />
        <Stat label="Combined AI Score" value={`${score} / 100`} />
        <Stat label="Searches Monitored" value={String(promptCount)} />
      </section>

      {/* VISIBILITY SCORE CARD */}
      <section
        className={`rounded-lg border p-6 shadow-sm ${bucket.bg}`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
              Visibility Score
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className={`text-5xl font-bold ${bucket.text}`}>
                {score}
              </span>
              <span className="text-lg text-slate-500">/ 100</span>
              <span
                className={`rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium ${bucket.text}`}
              >
                {bucket.label}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-700">
              Your firm appears in {totalMentions} out of {totalPrompts || promptCount}{" "}
              total AI searches
            </p>
            {trend && (
              <p
                className={`mt-1 text-sm font-medium ${
                  trend.up ? "text-green-700" : "text-red-700"
                }`}
              >
                {trend.up ? "▲" : "▼"} {trend.delta}% vs last week
              </p>
            )}
          </div>
          <div className="w-full sm:w-64">
            <div className="h-3 w-full rounded-full bg-white/60">
              <div
                className={`h-3 rounded-full ${bucket.bar}`}
                style={{ width: `${score}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* COMPETITOR INTELLIGENCE */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-navy">
          Who AI Is Recommending Instead of You
        </h2>
        {topCompetitors.length === 0 ? (
          <p className="mt-3 text-slate-600">No competitors detected yet</p>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 font-medium">Firm Name</th>
                <th className="py-2 text-right font-medium">Times Mentioned</th>
              </tr>
            </thead>
            <tbody>
              {topCompetitors.map((c, i) => (
                <tr
                  key={`${c.name}-${i}`}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="py-2 text-slate-800">{c.name}</td>
                  <td className="py-2 text-right text-slate-700">{c.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* PROMPT RESULTS TABLE */}
      <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-navy">Prompt Results</h2>
          <p className="mt-1 text-sm text-slate-500">
            Click any row to expand and see the full AI response.
          </p>
        </div>
        {promptResults.length === 0 ? (
          <p className="p-6 text-slate-600">
            No prompts yet — generate them in setup, then run a check.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            <li className="hidden grid-cols-[1fr_140px] gap-4 px-6 py-2 text-xs font-medium uppercase tracking-wide text-slate-500 sm:grid">
              <span>Search Query</span>
              <span className="text-right">ChatGPT Result</span>
            </li>
            {promptResults.map((p) => {
              const isOpen = expanded.has(p.prompt_id);
              return (
                <li key={p.prompt_id}>
                  <button
                    type="button"
                    onClick={() => toggleExpanded(p.prompt_id)}
                    className="grid w-full grid-cols-1 gap-2 px-6 py-4 text-left hover:bg-slate-50 sm:grid-cols-[1fr_140px] sm:items-center sm:gap-4"
                  >
                    <span className="text-slate-800">{p.prompt_text}</span>
                    <span className="flex items-center justify-start sm:justify-end">
                      {p.full_response ? (
                        p.firm_mentioned ? (
                          <Badge tone="green">
                            <Check /> Mentioned
                          </Badge>
                        ) : (
                          <Badge tone="red">
                            <X /> Not mentioned
                          </Badge>
                        )
                      ) : (
                        <span className="text-xs text-slate-400">
                          No data yet
                        </span>
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 text-sm text-slate-700">
                      {p.full_response ? (
                        <pre className="whitespace-pre-wrap font-sans">
                          {p.full_response}
                        </pre>
                      ) : (
                        <p className="text-slate-500">
                          No AI response captured for this prompt yet.
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* HISTORY */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-navy">8-Week Trend</h2>
        {history.length < 2 ? (
          <p className="mt-3 text-slate-600">
            Run checks weekly to see your trend over time
          </p>
        ) : (
          <TrendChart history={history} />
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p
        className={`mt-2 text-3xl font-bold ${accent ? accent : "text-navy"}`}
      >
        {value}
      </p>
    </div>
  );
}

function Badge({
  tone,
  children,
}: {
  tone: "green" | "red";
  children: React.ReactNode;
}) {
  const cls =
    tone === "green"
      ? "bg-green-100 text-green-800 border-green-200"
      : "bg-red-100 text-red-800 border-red-200";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {children}
    </span>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 010 1.4l-7 7a1 1 0 01-1.4 0l-3.3-3.3a1 1 0 011.4-1.4L9 11.6l6.3-6.3a1 1 0 011.4 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function X() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M4.3 4.3a1 1 0 011.4 0L10 8.6l4.3-4.3a1 1 0 111.4 1.4L11.4 10l4.3 4.3a1 1 0 01-1.4 1.4L10 11.4l-4.3 4.3a1 1 0 01-1.4-1.4L8.6 10 4.3 5.7a1 1 0 010-1.4z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function TrendChart({ history }: { history: WeeklyReport[] }) {
  const points = history
    .filter((h) => h.chatgpt_mention_rate != null)
    .map((h) => ({
      label: h.week_start,
      value: (h.chatgpt_mention_rate ?? 0) * 100,
    }));

  if (points.length < 2) {
    return (
      <p className="mt-3 text-slate-600">
        Run checks weekly to see your trend over time
      </p>
    );
  }

  const width = 600;
  const height = 200;
  const padX = 40;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const stepX = points.length > 1 ? innerW / (points.length - 1) : 0;
  const coords = points.map((p, i) => ({
    x: padX + i * stepX,
    y: padY + innerH - (p.value / 100) * innerH,
    label: p.label,
    value: p.value,
  }));

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <div className="mt-4 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        preserveAspectRatio="none"
        style={{ maxHeight: 240 }}
      >
        {[0, 25, 50, 75, 100].map((y) => {
          const yPos = padY + innerH - (y / 100) * innerH;
          return (
            <g key={y}>
              <line
                x1={padX}
                y1={yPos}
                x2={padX + innerW}
                y2={yPos}
                stroke="#e2e8f0"
                strokeWidth={1}
              />
              <text
                x={padX - 8}
                y={yPos + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {y}%
              </text>
            </g>
          );
        })}
        <polyline
          fill="none"
          stroke="#0F172A"
          strokeWidth={2}
          points={polyline}
        />
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r={3.5} fill="#F59E0B" />
            <text
              x={c.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-500 text-[9px]"
            >
              {c.label.slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

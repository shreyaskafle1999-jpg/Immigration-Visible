export type WeeklyReportEmailInput = {
  firmName: string;
  weekStart: string;
  score: number;
  totalMentions: number;
  totalPrompts: number;
  trendDelta: number | null;
  topCompetitors: Array<{ name: string; count: number }>;
  missedPrompts: Array<{ prompt_text: string }>;
  dashboardUrl: string;
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatWeekStart(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function scoreColor(score: number): string {
  if (score <= 30) return "#b91c1c"; // red-700
  if (score <= 60) return "#a16207"; // yellow-700
  if (score <= 80) return "#1d4ed8"; // blue-700
  return "#15803d"; // green-700
}

function scoreLabel(score: number): string {
  if (score <= 30) return "Critical";
  if (score <= 60) return "Needs Work";
  if (score <= 80) return "Good";
  return "Excellent";
}

export function renderWeeklyReportSubject(
  firmName: string,
  weekStart: string,
): string {
  return `Your AI Visibility Report — ${firmName} — Week of ${formatWeekStart(weekStart)}`;
}

export function renderWeeklyReportHtml(input: WeeklyReportEmailInput): string {
  const {
    firmName,
    weekStart,
    score,
    totalMentions,
    totalPrompts,
    trendDelta,
    topCompetitors,
    missedPrompts,
    dashboardUrl,
  } = input;

  const color = scoreColor(score);
  const label = scoreLabel(score);

  const trendBlock =
    trendDelta == null
      ? `<p style="margin:8px 0 0;font-size:14px;color:#475569;">No prior week to compare.</p>`
      : trendDelta >= 0
        ? `<p style="margin:8px 0 0;font-size:14px;color:#15803d;font-weight:600;">&#9650; Up ${trendDelta}% vs last week</p>`
        : `<p style="margin:8px 0 0;font-size:14px;color:#b91c1c;font-weight:600;">&#9660; Down ${Math.abs(trendDelta)}% vs last week</p>`;

  const competitorsList =
    topCompetitors.length === 0
      ? `<p style="margin:8px 0 0;color:#475569;">No competitors detected this week.</p>`
      : `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:12px;border-collapse:collapse;">
          ${topCompetitors
            .slice(0, 3)
            .map(
              (c, i) => `
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;">
                <strong style="color:#94a3b8;margin-right:8px;">${i + 1}.</strong>${escapeHtml(c.name)}
              </td>
              <td align="right" style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#475569;font-size:14px;">
                ${c.count} mention${c.count === 1 ? "" : "s"}
              </td>
            </tr>`,
            )
            .join("")}
        </table>`;

  const missedList =
    missedPrompts.length === 0
      ? `<p style="margin:8px 0 0;color:#475569;">Nice — no missed opportunities this week.</p>`
      : `<ol style="margin:12px 0 0;padding-left:20px;color:#0f172a;font-size:14px;line-height:1.5;">
          ${missedPrompts
            .slice(0, 3)
            .map((m) => `<li style="margin-bottom:6px;">${escapeHtml(m.prompt_text)}</li>`)
            .join("")}
        </ol>`;

  const safeFirm = escapeHtml(firmName);
  const formattedWeek = formatWeekStart(weekStart);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>AI Visibility Report</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#f1f5f9">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,0.06);">

          <!-- Header -->
          <tr>
            <td style="background-color:#0F172A;padding:28px 32px;color:#ffffff;">
              <p style="margin:0;font-size:14px;letter-spacing:0.04em;text-transform:uppercase;color:#94a3b8;">ImmigrationVisible</p>
              <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#ffffff;">${safeFirm}</h1>
              <p style="margin:4px 0 0;font-size:13px;color:#cbd5e1;">Week of ${escapeHtml(formattedWeek)}</p>
            </td>
          </tr>

          <!-- Hero metric -->
          <tr>
            <td style="padding:32px 32px 16px;text-align:center;">
              <p style="margin:0;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;color:#64748b;">Your AI Visibility Score this week</p>
              <p style="margin:12px 0 0;font-size:56px;line-height:1;font-weight:700;color:${color};">${score}<span style="font-size:24px;color:#94a3b8;font-weight:500;"> / 100</span></p>
              <p style="margin:8px 0 0;font-size:14px;font-weight:600;color:${color};">${label}</p>
              ${trendBlock}
            </td>
          </tr>

          <!-- ChatGPT mentions -->
          <tr>
            <td style="padding:8px 32px 24px;text-align:center;">
              <p style="margin:0;font-size:15px;color:#0f172a;">ChatGPT mentioned you in <strong>${totalMentions}</strong> of ${totalPrompts} searches</p>
            </td>
          </tr>

          <!-- Competitors -->
          <tr>
            <td style="padding:0 32px 8px;">
              <hr style="border:0;border-top:1px solid #e2e8f0;margin:0 0 20px;" />
              <h2 style="margin:0;font-size:16px;color:#0f172a;">Who AI Recommended Instead of You This Week</h2>
              ${competitorsList}
            </td>
          </tr>

          <!-- Missed opportunities -->
          <tr>
            <td style="padding:24px 32px 8px;">
              <hr style="border:0;border-top:1px solid #e2e8f0;margin:0 0 20px;" />
              <h2 style="margin:0;font-size:16px;color:#0f172a;">Your Biggest Missed Opportunities</h2>
              ${missedList}
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td align="center" style="padding:32px;">
              <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background-color:#F59E0B;color:#0F172A;padding:14px 32px;border-radius:6px;text-decoration:none;font-weight:600;font-size:15px;">See Your Full Report</a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:24px 32px;background-color:#f8fafc;color:#64748b;font-size:12px;border-top:1px solid #e2e8f0;">
              <p style="margin:0;">ImmigrationVisible &middot; AI visibility monitoring for immigration firms</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

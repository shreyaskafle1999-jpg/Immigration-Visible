// Strip common firm-name suffixes so we still match "Smith Law" when the firm
// is registered as "Smith Law, LLC" (and vice versa).
const FIRM_SUFFIX_PATTERNS: RegExp[] = [
  /,?\s+p\.?l\.?l\.?c\.?\s*$/i,
  /,?\s+l\.?l\.?c\.?\s*$/i,
  /,?\s+p\.?c\.?\s*$/i,
  /,?\s+inc\.?\s*$/i,
  /,?\s+law firm\s*$/i,
  /,?\s+law offices?\s*$/i,
  /,?\s+law group\s*$/i,
  /,?\s+lawyers?\s*$/i,
  /,?\s+attorneys?\s*$/i,
  /,?\s+&\s+associates\s*$/i,
  /,?\s+law\s*$/i,
];

function stripSuffix(name: string): string {
  let out = name.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const re of FIRM_SUFFIX_PATTERNS) {
      const next = out.replace(re, "").trim();
      if (next !== out && next.length >= 3) {
        out = next;
        changed = true;
        break;
      }
    }
  }
  return out;
}

export function checkMention(responseText: string, firmName: string): boolean {
  if (!responseText || !firmName) return false;
  const lcText = responseText.toLowerCase();

  const variants = new Set<string>();
  const original = firmName.trim();
  if (original.length >= 3) variants.add(original.toLowerCase());

  const stripped = stripSuffix(original);
  if (stripped.length >= 3) variants.add(stripped.toLowerCase());

  for (const v of variants) {
    if (lcText.includes(v)) return true;
  }
  return false;
}

// Words we never want as the leading capitalized token of an "extracted" firm
// name. Cheap stop-word filter to cut down on obvious false positives.
const LEADING_STOPWORDS = new Set([
  "The", "A", "An", "And", "Or", "But", "If", "When", "Where", "Why", "How",
  "What", "Who", "Which", "This", "That", "These", "Those", "Best", "Top",
  "Find", "Some", "Many", "Most", "Other", "Several", "Local", "Specialized",
  "Experienced", "Qualified", "Reputable", "Trusted", "Recommended", "Popular",
  "Here", "There", "You", "Your", "Our", "My", "Their", "His", "Her", "Its",
  "Look", "Search", "Consider", "Hire", "Contact", "Reach", "Call", "Visit",
  "Some", "All", "Any", "Each", "Every",
]);

const FIRM_TAIL_PATTERN =
  "(?:Law\\s+Firm|Law\\s+Offices?|Law\\s+Group|Lawyers?|Attorneys?(?:\\s+at\\s+Law)?|Immigration\\s+Law|Immigration\\s+Attorneys?|Legal(?:\\s+Group)?|&\\s+Associates|PLLC|LLC|P\\.?C\\.?)";

const NAME_CHARS = "[A-Z][A-Za-z'\\-\\.]*";
const NAME_RUN = `${NAME_CHARS}(?:\\s+(?:&|and|de|la|von|van|der|del|of)\\s+${NAME_CHARS}|\\s+${NAME_CHARS}){0,4}`;

const FULL_RE = new RegExp(`\\b(${NAME_RUN})\\s+${FIRM_TAIL_PATTERN}\\b`, "g");

export function extractCompetitors(responseText: string): string[] {
  if (!responseText) return [];
  const found = new Set<string>();

  let m: RegExpExecArray | null;
  while ((m = FULL_RE.exec(responseText)) !== null) {
    const full = m[0].trim();
    const lead = m[1].split(/\s+/)[0];
    if (LEADING_STOPWORDS.has(lead)) continue;
    // Trim trailing punctuation
    const cleaned = full.replace(/[.,;:]+$/, "").trim();
    if (cleaned.length >= 5 && cleaned.length <= 100) {
      found.add(cleaned);
    }
  }
  return Array.from(found);
}

-- ImmigrationVisible initial schema

CREATE TABLE firms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id),
  firm_name TEXT NOT NULL,
  attorney_name TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  website_url TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  plan TEXT DEFAULT 'trial',
  trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID REFERENCES firms(id) ON DELETE CASCADE,
  prompt_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE monitoring_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID REFERENCES firms(id) ON DELETE CASCADE,
  prompt_id UUID REFERENCES prompts(id) ON DELETE CASCADE,
  ai_platform TEXT NOT NULL,
  full_response TEXT,
  firm_mentioned BOOLEAN DEFAULT FALSE,
  competitors_mentioned TEXT[],
  checked_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE weekly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID REFERENCES firms(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  chatgpt_mention_rate NUMERIC,
  perplexity_mention_rate NUMERIC,
  total_prompts_checked INTEGER,
  total_mentions INTEGER,
  top_competitors JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Helpful indexes
CREATE INDEX idx_firms_owner_id ON firms(owner_id);
CREATE INDEX idx_prompts_firm_id ON prompts(firm_id);
CREATE INDEX idx_monitoring_results_firm_id ON monitoring_results(firm_id);
CREATE INDEX idx_monitoring_results_prompt_id ON monitoring_results(prompt_id);
CREATE INDEX idx_weekly_reports_firm_id ON weekly_reports(firm_id);

-- Enable Row Level Security
ALTER TABLE firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_reports ENABLE ROW LEVEL SECURITY;

-- firms: owner can CRUD their own firm
CREATE POLICY "firms_select_own"
  ON firms FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY "firms_insert_own"
  ON firms FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "firms_update_own"
  ON firms FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "firms_delete_own"
  ON firms FOR DELETE
  USING (owner_id = auth.uid());

-- prompts: scoped to user's firm
CREATE POLICY "prompts_select_own"
  ON prompts FOR SELECT
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "prompts_insert_own"
  ON prompts FOR INSERT
  WITH CHECK (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "prompts_update_own"
  ON prompts FOR UPDATE
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()))
  WITH CHECK (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "prompts_delete_own"
  ON prompts FOR DELETE
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

-- monitoring_results: scoped to user's firm
CREATE POLICY "monitoring_results_select_own"
  ON monitoring_results FOR SELECT
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "monitoring_results_insert_own"
  ON monitoring_results FOR INSERT
  WITH CHECK (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "monitoring_results_update_own"
  ON monitoring_results FOR UPDATE
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()))
  WITH CHECK (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "monitoring_results_delete_own"
  ON monitoring_results FOR DELETE
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

-- weekly_reports: scoped to user's firm
CREATE POLICY "weekly_reports_select_own"
  ON weekly_reports FOR SELECT
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "weekly_reports_insert_own"
  ON weekly_reports FOR INSERT
  WITH CHECK (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "weekly_reports_update_own"
  ON weekly_reports FOR UPDATE
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()))
  WITH CHECK (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

CREATE POLICY "weekly_reports_delete_own"
  ON weekly_reports FOR DELETE
  USING (firm_id IN (SELECT id FROM firms WHERE owner_id = auth.uid()));

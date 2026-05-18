export type AccessStatus = "trial" | "trial_expired" | "active" | "expired";

export type Access = {
  status: AccessStatus;
  plan: "trial" | "starter" | "agency" | "expired" | string;
  trialDaysLeft: number | null;
  canRun: boolean;
};

const DAY = 1000 * 60 * 60 * 24;

export function computeAccess(firm: {
  plan: string | null;
  trial_ends_at: string | null;
}): Access {
  const plan = (firm.plan ?? "trial").toLowerCase();

  if (plan === "starter" || plan === "agency") {
    return {
      status: "active",
      plan,
      trialDaysLeft: null,
      canRun: true,
    };
  }

  if (plan === "expired") {
    return {
      status: "expired",
      plan,
      trialDaysLeft: null,
      canRun: false,
    };
  }

  // Trial path
  const endsAt = firm.trial_ends_at ? new Date(firm.trial_ends_at) : null;
  if (!endsAt || isNaN(endsAt.getTime())) {
    return { status: "trial", plan: "trial", trialDaysLeft: null, canRun: true };
  }
  const msLeft = endsAt.getTime() - Date.now();
  if (msLeft <= 0) {
    return {
      status: "trial_expired",
      plan: "trial",
      trialDaysLeft: 0,
      canRun: false,
    };
  }
  return {
    status: "trial",
    plan: "trial",
    trialDaysLeft: Math.max(1, Math.ceil(msLeft / DAY)),
    canRun: true,
  };
}

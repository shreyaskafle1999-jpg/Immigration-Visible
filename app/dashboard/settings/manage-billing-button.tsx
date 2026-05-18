"use client";

import { useState } from "react";
import Spinner from "@/components/spinner";
import { useToast } from "@/components/toaster";

export default function ManageBillingButton({
  disabled,
}: {
  disabled: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function onClick() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        toast({
          kind: "error",
          text: json.error ?? `Could not open portal (${res.status})`,
        });
        setLoading(false);
        return;
      }
      window.location.href = json.url;
    } catch (e) {
      toast({
        kind: "error",
        text: e instanceof Error ? e.message : "Network error.",
      });
      setLoading(false);
    }
  }

  if (disabled) {
    return (
      <p className="text-sm text-slate-500">
        Once you upgrade to a paid plan, you&apos;ll be able to manage billing
        here.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <Spinner size="sm" />}
      {loading ? "Opening..." : "Manage Billing"}
    </button>
  );
}

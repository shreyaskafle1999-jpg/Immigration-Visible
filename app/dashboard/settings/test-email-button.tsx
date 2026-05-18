"use client";

import { useState } from "react";
import Spinner from "@/components/spinner";
import { useToast } from "@/components/toaster";

export default function TestEmailButton() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function send() {
    setLoading(true);
    try {
      const res = await fetch("/api/email/send-test", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          kind: "error",
          text: json.error ?? `Failed to send (${res.status})`,
        });
        return;
      }
      toast({ kind: "success", text: "Test report sent to your email" });
    } catch (e) {
      toast({
        kind: "error",
        text: e instanceof Error ? e.message : "Network error.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={send}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <Spinner size="sm" />}
      {loading ? "Sending..." : "Send Test Email"}
    </button>
  );
}

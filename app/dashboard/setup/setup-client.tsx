"use client";

import { useState, useTransition } from "react";
import { savePromptsAndStart } from "./actions";
import Spinner from "@/components/spinner";
import { useToast } from "@/components/toaster";

type Firm = {
  id: string;
  firm_name: string;
  attorney_name: string | null;
  city: string;
  state: string;
};

type Prompt = { id: string; prompt_text: string };

export default function SetupClient({
  firm,
  initialPrompts,
}: {
  firm: Firm;
  initialPrompts: Prompt[];
}) {
  const [prompts, setPrompts] = useState<Prompt[]>(initialPrompts);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();

  const hasPrompts = prompts.length > 0;

  async function generate() {
    const wasRegenerate = hasPrompts;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/prompts/generate", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Generation failed.";
        setError(msg);
        toast({ kind: "error", text: msg });
        return;
      }
      setPrompts(json.prompts ?? []);
      toast({
        kind: "success",
        text: wasRegenerate
          ? "Prompts regenerated successfully."
          : "Prompts generated successfully.",
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error.";
      setError(msg);
      toast({ kind: "error", text: msg });
    } finally {
      setGenerating(false);
    }
  }

  function updatePromptText(index: number, text: string) {
    setPrompts((curr) =>
      curr.map((p, i) => (i === index ? { ...p, prompt_text: text } : p)),
    );
  }

  function handleSave() {
    startSaving(async () => {
      await savePromptsAndStart(prompts);
    });
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold text-navy">
        Welcome{firm.attorney_name ? `, ${firm.attorney_name}` : ""}.
      </h1>
      <p className="mt-2 text-slate-600">
        Let&apos;s set up monitoring for{" "}
        <span className="font-medium text-navy">{firm.firm_name}</span> —{" "}
        {firm.city}, {firm.state}.
      </p>

      {!hasPrompts && !generating && (
        <div className="mt-10 rounded-lg border border-slate-200 p-8">
          <h2 className="text-xl font-semibold text-navy">
            Generate your monitoring prompts
          </h2>
          <p className="mt-3 text-slate-600">
            We will generate 20 search prompts that potential immigration clients
            type into ChatGPT when looking for an attorney in your city.
          </p>
          <button
            type="button"
            onClick={generate}
            className="mt-6 rounded-md bg-amber px-6 py-3 font-semibold text-navy hover:bg-amber/90"
          >
            Generate My Monitoring Prompts
          </button>
          {error && (
            <p className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      )}

      {generating && (
        <div className="mt-10 flex flex-col items-center justify-center rounded-lg border border-slate-200 p-12">
          <Spinner size="lg" />
          <p className="mt-4 text-slate-700">
            Generating your personalized monitoring prompts...
          </p>
        </div>
      )}

      {hasPrompts && !generating && (
        <div className="mt-10">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold text-navy">
                Your monitoring prompts
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Click any prompt to edit it.
              </p>
            </div>
            <button
              type="button"
              onClick={generate}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Regenerate
            </button>
          </div>

          {error && (
            <p className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <ol className="mt-6 space-y-2">
            {prompts.map((p, i) => {
              const isEditing = editingIndex === i;
              return (
                <li
                  key={p.id}
                  className="flex items-start gap-3 rounded-md border border-slate-200 p-3 hover:border-slate-300"
                >
                  <span className="mt-1 w-6 shrink-0 text-right text-sm font-medium text-slate-500">
                    {i + 1}.
                  </span>
                  {isEditing ? (
                    <input
                      autoFocus
                      type="text"
                      value={p.prompt_text}
                      onChange={(e) => updatePromptText(i, e.target.value)}
                      onBlur={() => setEditingIndex(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === "Escape") {
                          setEditingIndex(null);
                        }
                      }}
                      className="flex-1 rounded-md border border-navy px-2 py-1 text-slate-900 focus:outline-none focus:ring-1 focus:ring-navy"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingIndex(i)}
                      className="flex-1 cursor-text rounded-md px-2 py-1 text-left text-slate-800 hover:bg-slate-50"
                    >
                      {p.prompt_text}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="rounded-md bg-amber px-6 py-3 font-semibold text-navy hover:bg-amber/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Looks Good — Start Monitoring"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


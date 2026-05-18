"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

type ToastKind = "success" | "error" | "info";

type Toast = {
  id: number;
  kind: ToastKind;
  text: string;
};

type ToastInput = { kind?: ToastKind; text: string };

type Ctx = {
  toast: (t: ToastInput) => void;
};

const ToastCtx = createContext<Ctx | null>(null);

const TOAST_DURATION_MS = 4500;

export function useToast(): Ctx {
  const ctx = useContext(ToastCtx);
  if (!ctx) {
    // Fail soft so a stray hook call doesn't blank the page.
    return { toast: () => undefined };
  }
  return ctx;
}

export function ToasterProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((t: ToastInput) => {
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? Date.now() + Math.random()
        : Date.now() + Math.random();
    const kind: ToastKind = t.kind ?? "success";
    setToasts((curr) => [...curr, { id, kind, text: t.text }]);
    window.setTimeout(() => {
      setToasts((curr) => curr.filter((x) => x.id !== id));
    }, TOAST_DURATION_MS);
  }, []);

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setOpen(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const palette =
    toast.kind === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : toast.kind === "error"
        ? "border-red-200 bg-red-50 text-red-800"
        : "border-slate-200 bg-white text-slate-800";

  return (
    <div
      className={`pointer-events-auto rounded-md border px-4 py-3 text-sm shadow-md transition-all duration-200 ${palette} ${
        open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      }`}
    >
      {toast.text}
    </div>
  );
}

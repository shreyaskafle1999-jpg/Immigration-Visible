"use client";

import { useEffect, useRef } from "react";
import { useToast } from "@/components/toaster";

export default function NoticeToast({
  notice,
  error,
}: {
  notice?: string;
  error?: string;
}) {
  const { toast } = useToast();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    if (notice === "saved") {
      toast({ kind: "success", text: "Settings saved." });
      fired.current = true;
    } else if (error) {
      toast({ kind: "error", text: error });
      fired.current = true;
    }
  }, [notice, error, toast]);

  return null;
}

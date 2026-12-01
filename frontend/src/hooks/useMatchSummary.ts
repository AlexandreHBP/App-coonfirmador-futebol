/** Resumo do jogo atual: polling de 20s com a aba visível + refetch ao focar. */
import { useCallback, useEffect, useRef, useState } from "react";
import { MatchService } from "@/services/match.service";
import { getErrorMessage } from "@/utils/error.utils";
import type { MatchSummary } from "@/types/models/match";

const POLL_MS = 20_000;

export function useMatchSummary(groupId: number) {
  const [summary, setSummary] = useState<MatchSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const refetch = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setSummary(await MatchService.getCurrent(groupId));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    setLoading(true);
    void refetch();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refetch();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void refetch();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refetch]);

  return { summary, setSummary, loading, error, refetch };
}

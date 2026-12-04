/**
 * Resumo do jogo atual com polling silencioso.
 * - Intervalo de 2s com a aba visível; pausa em aba oculta e retoma com busca imediata.
 * - Sem spinner após o 1º carregamento; não empilha requisições (setTimeout encadeado).
 * - Erro de rede: mantém o último dado e dobra o intervalo (com jitter) até 10s; volta a 2s ao recuperar.
 * - 401 (sessão) e 403/404 (sem acesso / jogo inexistente) interrompem o polling. Ele só retoma
 *   ao remontar a tela (ex.: novo login), ao trocar de grupo ou ao chamar `refetch()`.
 * - Usa ETag/If-None-Match (304 não altera o estado).
 * - Todo o estado do polling é local a cada execução do efeito (StrictMode e troca de groupId
 *   não compartilham timers, ETag ou requisições); cancelamento nunca vira erro de rede.
 * - Resposta de poll iniciado antes de uma mutação local (setSummary) ou antes/durante `paused`
 *   é descartada via contador de mutação capturado no início do poll.
 */
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { MatchService } from "@/services/match.service";
import { getErrorMessage } from "@/utils/error.utils";
import type { MatchSummary } from "@/types/models/match";

export const POLL_MS = 2_000;
export const POLL_MAX_MS = 10_000;
const STOP_STATUSES = [401, 403, 404];

interface Options {
  /** Enquanto true, o ciclo é pulado (ex.: mutação do usuário em andamento). */
  paused?: boolean;
}

interface Run {
  active: boolean;
  stopped: boolean;
  delay: number;
  etag: string | null;
  timer: ReturnType<typeof setTimeout> | null;
  ctrl: AbortController | null;
  refetch: () => Promise<void>;
}

export function useMatchSummary(groupId: number, { paused = false }: Options = {}) {
  const [summary, setSummaryState] = useState<MatchSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pausedRef = useRef(paused);
  const mutation = useRef(0);
  const runRef = useRef<Run | null>(null);

  const setSummary = useCallback((value: MatchSummary | null) => {
    mutation.current += 1;
    setSummaryState(value);
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) mutation.current += 1; // invalida polls já em voo
  }, [paused]);

  useEffect(() => {
    const run: Run = { active: true, stopped: false, delay: POLL_MS, etag: null, timer: null, ctrl: null, refetch: async () => undefined };
    runRef.current = run;
    setSummaryState(null);
    setError("");
    setLoading(true);

    const clearTimer = () => {
      if (run.timer) clearTimeout(run.timer);
      run.timer = null;
    };

    /** Uma busca por vez: `force` cancela a que está em voo; senão o ciclo é pulado. */
    const fetchOnce = async (force = false): Promise<void> => {
      if (!run.active || (run.ctrl && !force) || (pausedRef.current && !force)) return;
      run.ctrl?.abort();
      const ctrl = new AbortController();
      run.ctrl = ctrl;
      const startedAt = mutation.current;
      try {
        const res = await MatchService.getCurrentIfChanged(groupId, run.etag, ctrl.signal);
        if (!run.active || ctrl.signal.aborted) return;
        run.delay = POLL_MS;
        setError("");
        if (!res.data) return;
        if (mutation.current === startedAt && !pausedRef.current) {
          run.etag = res.etag;
          setSummaryState(res.data);
        } else {
          run.etag = null; // descartada: a próxima busca traz o payload completo
        }
      } catch (err) {
        if (!run.active || ctrl.signal.aborted || axios.isCancel(err)) return;
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status !== undefined && STOP_STATUSES.includes(status)) run.stopped = true;
        else run.delay = Math.min(run.delay * 2, POLL_MAX_MS);
        setError(getErrorMessage(err));
      } finally {
        if (run.ctrl === ctrl) run.ctrl = null;
        if (run.active && !ctrl.signal.aborted) setLoading(false);
      }
    };

    const schedule = () => {
      clearTimer();
      if (!run.active || run.stopped || document.hidden) return;
      const jitter = run.delay > POLL_MS ? 0.9 + Math.random() * 0.2 : 1;
      const wait = Math.min(run.delay * jitter, POLL_MAX_MS);
      run.timer = setTimeout(async () => {
        await fetchOnce();
        schedule();
      }, wait);
    };

    const cycle = async (force = false) => {
      clearTimer();
      await fetchOnce(force);
      schedule();
    };

    run.refetch = async () => {
      run.etag = null;
      run.stopped = false;
      await cycle(true);
    };

    const onVisibility = () => {
      if (document.hidden) clearTimer();
      else void cycle();
    };

    void cycle();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      run.active = false;
      clearTimer();
      run.ctrl?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      if (runRef.current === run) runRef.current = null;
    };
  }, [groupId]);

  const refetch = useCallback(async () => {
    await runRef.current?.refetch();
  }, []);

  return { summary, setSummary, loading, error, refetch };
}

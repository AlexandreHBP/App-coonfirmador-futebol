import { act, renderHook } from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POLL_MAX_MS, POLL_MS, useMatchSummary } from "./useMatchSummary";
import { MatchService } from "@/services/match.service";
import { AxiosError, CanceledError } from "axios";
import type { MatchSummary } from "@/types/models/match";

vi.mock("@/services/match.service", () => ({ MatchService: { getCurrentIfChanged: vi.fn() } }));

const fetchMock = vi.mocked(MatchService.getCurrentIfChanged);
const summary = (n: number) => ({ match: null, totals: { totalPresent: n } }) as unknown as MatchSummary;
const ok = (n: number) => ({ data: summary(n), etag: `"${n}"` });

const original = Object.getOwnPropertyDescriptor(Document.prototype, "hidden");
const httpError = (status: number) =>
  new AxiosError("fail", "ERR", undefined, undefined, { status } as never);

function setHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event("visibilitychange"));
}

const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe("useMatchSummary", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    setHidden(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (original) Object.defineProperty(document, "hidden", original);
    else Reflect.deleteProperty(document, "hidden");
  });

  it("busca de imediato e depois a cada 2s, sem loader nos ciclos seguintes", async () => {
    fetchMock.mockResolvedValue(ok(1));
    const { result } = renderHook(() => useMatchSummary(1));
    await tick(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.loading).toBe(false);
    await tick(POLL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.loading).toBe(false);
    expect(fetchMock.mock.calls[1][1]).toBe('"1"');
  });

  it("304 mantém o dado atual", async () => {
    fetchMock.mockResolvedValueOnce(ok(1)).mockResolvedValue({ data: null, etag: '"1"' });
    const { result } = renderHook(() => useMatchSummary(1));
    await tick(0);
    const first = result.current.summary;
    await tick(POLL_MS);
    expect(fetchMock.mock.calls[1][1]).toBe('"1"');
    expect(result.current.summary).toBe(first);
  });

  it("pausa com a aba oculta e retoma com busca imediata", async () => {
    fetchMock.mockResolvedValue(ok(1));
    renderHook(() => useMatchSummary(1));
    await tick(0);
    act(() => setHidden(true));
    await tick(POLL_MS * 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    act(() => setHidden(false));
    await tick(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("não empilha requisições", async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    renderHook(() => useMatchSummary(1));
    await tick(POLL_MS * 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("faz backoff até 10s, mantém o dado e volta a 2s ao recuperar", async () => {
    fetchMock.mockResolvedValueOnce(ok(1));
    const { result } = renderHook(() => useMatchSummary(1));
    await tick(0);
    fetchMock.mockRejectedValue(new Error("Network Error"));
    await tick(2000); // falha 1 -> próximo em 4s
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await tick(3999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await tick(1); // falha 2 -> 8s
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await tick(8000); // falha 3 -> 10s (teto)
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(POLL_MAX_MS).toBe(10_000);
    await tick(9999);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    fetchMock.mockResolvedValue(ok(2));
    await tick(1);
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(result.current.summary?.totals.totalPresent).toBe(2);
    await tick(POLL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("descarta resposta de polling que ficou obsoleta por atualização otimista", async () => {
    fetchMock.mockResolvedValueOnce(ok(1));
    const { result } = renderHook(() => useMatchSummary(1));
    await tick(0);
    let resolve: (v: ReturnType<typeof ok>) => void = () => undefined;
    fetchMock.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    await tick(POLL_MS);
    act(() => result.current.setSummary(summary(99)));
    await act(async () => resolve(ok(2)));
    expect(result.current.summary?.totals.totalPresent).toBe(99);
  });

  it("pula ciclos enquanto paused", async () => {
    fetchMock.mockResolvedValue(ok(1));
    const { rerender } = renderHook(({ p }) => useMatchSummary(1, { paused: p }), { initialProps: { p: false } });
    await tick(0);
    rerender({ p: true });
    await tick(POLL_MS * 3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    rerender({ p: false });
    await tick(POLL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("limpa timers e listeners ao desmontar", async () => {
    fetchMock.mockResolvedValue(ok(1));
    const { unmount } = renderHook(() => useMatchSummary(1));
    await tick(0);
    const signal = fetchMock.mock.calls[0][2] as AbortSignal;
    fetchMock.mockReturnValue(new Promise(() => undefined));
    await tick(POLL_MS);
    const pending = fetchMock.mock.calls[1][2] as AbortSignal;
    expect(pending.aborted).toBe(false);
    unmount();
    expect(pending.aborted).toBe(true);
    expect(signal).toBeDefined();
    await tick(POLL_MS * 5);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    act(() => setHidden(true));
    act(() => setHidden(false));
    await tick(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("401 interrompe o polling e retoma só ao remontar", async () => {
    fetchMock.mockResolvedValueOnce(ok(1)).mockRejectedValue(httpError(401));
    const { unmount } = renderHook(() => useMatchSummary(1));
    await tick(POLL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await tick(POLL_MS * 10);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    unmount();
    fetchMock.mockResolvedValue(ok(3));
    renderHook(() => useMatchSummary(1));
    await tick(POLL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("403/404 não entram em backoff: o polling para", async () => {
    fetchMock.mockRejectedValue(httpError(404));
    renderHook(() => useMatchSummary(1));
    await tick(POLL_MS * 10);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("descarta resposta de poll iniciado antes de paused, mesmo após paused voltar a false", async () => {
    fetchMock.mockResolvedValueOnce(ok(1));
    const { result, rerender } = renderHook(({ p }) => useMatchSummary(1, { paused: p }), { initialProps: { p: false } });
    await tick(0);
    let resolve: (v: ReturnType<typeof ok>) => void = () => undefined;
    fetchMock.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    await tick(POLL_MS);
    rerender({ p: true });
    rerender({ p: false });
    await act(async () => resolve(ok(2)));
    expect(result.current.summary?.totals.totalPresent).toBe(1);
  });

  it("refetch cancela a busca em voo e dispara outra", async () => {
    fetchMock.mockResolvedValueOnce(ok(1));
    const { result } = renderHook(() => useMatchSummary(1));
    await tick(0);
    fetchMock.mockReturnValueOnce(new Promise(() => undefined));
    await tick(POLL_MS);
    const stale = fetchMock.mock.calls[1][2] as AbortSignal;
    fetchMock.mockResolvedValueOnce(ok(5));
    await act(async () => { await result.current.refetch(); });
    expect(stale.aborted).toBe(true);
    expect(fetchMock.mock.calls[2][1]).toBeNull();
    expect(result.current.summary?.totals.totalPresent).toBe(5);
  });

  it("StrictMode: carrega na primeira vez, sem erro de cancelamento nem backoff", async () => {
    fetchMock.mockImplementation(async (_g, _e, signal) => {
      await Promise.resolve();
      if (signal?.aborted) throw new CanceledError();
      return ok(1);
    });
    const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    const { result } = renderHook(() => useMatchSummary(1), { wrapper });
    await tick(0);
    expect(result.current.summary?.totals.totalPresent).toBe(1);
    expect(result.current.error).toBe("");
    expect(result.current.loading).toBe(false);
    const calls = fetchMock.mock.calls.length;
    await tick(POLL_MS);
    expect(fetchMock.mock.calls.length).toBe(calls + 1); // ainda em 2s
  });

  it("troca de groupId: limpa o dado, busca o novo grupo e ignora resposta tardia do anterior", async () => {
    let resolveA: (v: ReturnType<typeof ok>) => void = () => undefined;
    fetchMock.mockImplementation((g) =>
      g === 1 ? new Promise((r) => { resolveA = r; }) : Promise.resolve({ data: summary(22), etag: '"b"' }),
    );
    const { result, rerender } = renderHook(({ g }) => useMatchSummary(g), { initialProps: { g: 1 } });
    await tick(0);
    rerender({ g: 2 });
    await tick(0);
    expect(fetchMock.mock.calls[1][0]).toBe(2);
    expect(result.current.summary?.totals.totalPresent).toBe(22);
    await act(async () => resolveA(ok(11)));
    expect(result.current.summary?.totals.totalPresent).toBe(22);
    await tick(POLL_MS);
    expect(fetchMock.mock.calls[2][1]).toBe('"b"');
  });
});

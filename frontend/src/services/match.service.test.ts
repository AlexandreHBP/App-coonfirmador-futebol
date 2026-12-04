import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { MatchService } from "./match.service";

afterEach(() => vi.restoreAllMocks());

describe("MatchService.getCurrentIfChanged", () => {
  it("200: devolve dados e ETag e envia If-None-Match quando há etag", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ status: 200, data: { a: 1 }, headers: { etag: 'W/"x"' } });
    const res = await MatchService.getCurrentIfChanged(1, '"old"');
    expect(res).toEqual({ data: { a: 1 }, etag: 'W/"x"' });
    const config = get.mock.calls[0][1];
    expect(config?.headers).toEqual({ "If-None-Match": '"old"' });
    expect(config?.validateStatus?.(304)).toBe(true);
    expect(config?.validateStatus?.(500)).toBe(false);
  });

  it("304: data null e mantém o etag", async () => {
    vi.spyOn(api, "get").mockResolvedValue({ status: 304, data: "", headers: {} });
    expect(await MatchService.getCurrentIfChanged(1, '"old"')).toEqual({ data: null, etag: '"old"' });
  });

  it("sem ETag no servidor nem no cliente: etag null e sem header condicional", async () => {
    const get = vi.spyOn(api, "get").mockResolvedValue({ status: 200, data: {}, headers: {} });
    expect((await MatchService.getCurrentIfChanged(1, null)).etag).toBeNull();
    expect(get.mock.calls[0][1]?.headers).toBeUndefined();
  });
});

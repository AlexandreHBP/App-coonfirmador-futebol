import { describe, expect, it } from "vitest";
import { formatDateTime, minusMinutesIso, splitInZone, toUtcIso } from "./date.utils";

describe("date.utils", () => {
  it("converte data+hora do fuso do grupo para UTC", () => {
    expect(toUtcIso("2026-12-05", "20:30", "America/Sao_Paulo")).toBe("2026-12-05T23:30:00.000Z");
  });

  it("separa ISO UTC em data e hora no fuso do grupo", () => {
    expect(splitInZone("2026-12-05T23:30:00.000Z", "America/Sao_Paulo")).toEqual({ date: "2026-12-05", time: "20:30" });
  });

  it("formata em pt-br no fuso do grupo", () => {
    expect(formatDateTime("2026-12-05T23:30:00.000Z", "America/Sao_Paulo")).toBe("sáb, 05/12 às 20:30");
  });

  it("calcula o prazo 2h antes do jogo", () => {
    expect(minusMinutesIso("2026-12-05T23:30:00.000Z", 120)).toBe("2026-12-05T21:30:00.000Z");
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import MyAttendanceSection from "./MyAttendanceSection";
import { makeSummary } from "./fixtures";

describe("MyAttendanceSection", () => {
  it("chama onChange ao tocar em Vou jogar", async () => {
    const onChange = vi.fn();
    render(<MyAttendanceSection summary={makeSummary()} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: /vou jogar/i }));
    expect(onChange).toHaveBeenCalledWith("going", 0);
  });

  it("escolher 2 avulsos envia going com 2", async () => {
    const onChange = vi.fn();
    render(<MyAttendanceSection summary={makeSummary()} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(onChange).toHaveBeenCalledWith("going", 2);
  });

  it("Não vou zera os avulsos", async () => {
    const onChange = vi.fn();
    const summary = makeSummary({ myAttendance: { status: "going", guestsCount: 2, goalkeeperSlot: null } });
    render(<MyAttendanceSection summary={summary} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: /não vou/i }));
    expect(onChange).toHaveBeenCalledWith("not_going", 0);
  });

  it("desabilita tudo depois do prazo", () => {
    const base = makeSummary();
    const summary = makeSummary({ match: { ...base.match!, canPlayerChange: false } });
    render(<MyAttendanceSection summary={summary} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: /vou jogar/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "1" })).toBeDisabled();
  });
});

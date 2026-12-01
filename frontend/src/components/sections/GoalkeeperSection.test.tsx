import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import GoalkeeperSection from "./GoalkeeperSection";
import { makeSummary } from "./fixtures";

const occupied = makeSummary({
  goalkeeperSlots: [{ slot: 1, user: { id: 9, name: "Carlos" } }, { slot: 2, user: null }],
});

describe("GoalkeeperSection", () => {
  it("mostra quem ocupa a vaga e que a outra está livre", () => {
    render(<GoalkeeperSection summary={occupied} currentUserId={1} onClaim={vi.fn()} onRelease={vi.fn()} />);
    expect(within(screen.getByTestId("goalkeeper-1")).getByText("Carlos")).toBeInTheDocument();
    expect(within(screen.getByTestId("goalkeeper-1")).getByText("Ocupado")).toBeInTheDocument();
    expect(within(screen.getByTestId("goalkeeper-2")).getByText("Livre")).toBeInTheDocument();
  });

  it("assume a vaga livre", async () => {
    const onClaim = vi.fn();
    render(<GoalkeeperSection summary={occupied} currentUserId={1} onClaim={onClaim} onRelease={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Assumir" }));
    expect(onClaim).toHaveBeenCalledWith(2);
  });

  it("só quem ocupa pode liberar (jogador comum não vê liberar na vaga alheia)", () => {
    render(<GoalkeeperSection summary={occupied} currentUserId={1} onClaim={vi.fn()} onRelease={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /liberar/i })).not.toBeInTheDocument();
  });

  it("quem ocupa vê Você e consegue liberar", async () => {
    const onRelease = vi.fn();
    render(<GoalkeeperSection summary={occupied} currentUserId={9} onClaim={vi.fn()} onRelease={onRelease} />);
    expect(screen.getByText("Você")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /liberar/i }));
    expect(onRelease).toHaveBeenCalledWith(1);
  });
});

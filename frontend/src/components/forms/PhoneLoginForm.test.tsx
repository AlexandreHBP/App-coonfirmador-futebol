import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PhoneLoginForm from "./PhoneLoginForm";
import { AuthService } from "@/services/auth.service";

vi.mock("@/services/auth.service", () => ({ AuthService: { requestOtp: vi.fn() } }));

describe("PhoneLoginForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejeita telefone incompleto", async () => {
    render(<PhoneLoginForm verifyOtp={vi.fn()} />);
    await userEvent.type(screen.getByLabelText("Celular"), "1199");
    await userEvent.click(screen.getByRole("button", { name: /enviar código/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/DDD/);
    expect(AuthService.requestOtp).not.toHaveBeenCalled();
  });

  it("pede o código com o telefone normalizado e verifica ao completar 6 dígitos", async () => {
    vi.mocked(AuthService.requestOtp).mockResolvedValue({ expiresInSeconds: 600, devCode: "123456" });
    const verifyOtp = vi.fn().mockResolvedValue(undefined);
    render(<PhoneLoginForm verifyOtp={verifyOtp} />);
    await userEvent.type(screen.getByLabelText("Celular"), "11912345678");
    expect(screen.getByLabelText("Celular")).toHaveValue("(11) 91234-5678");
    await userEvent.click(screen.getByRole("button", { name: /enviar código/i }));
    await waitFor(() => expect(AuthService.requestOtp).toHaveBeenCalledWith("5511912345678"));
    await userEvent.click(await screen.findByRole("button", { name: "123456" }));
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(verifyOtp).toHaveBeenCalledWith({ phone: "5511912345678", code: "123456", name: undefined }));
  });
});

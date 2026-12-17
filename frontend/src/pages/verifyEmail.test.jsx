import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { renderWithProviders } from "../test/renderWithProviders";
import { resendVerification, verifyEmail } from "../api/auth";
import VerifyEmailPage from "./verifyEmail";

vi.mock("../api/auth", () => ({ verifyEmail: vi.fn(), resendVerification: vi.fn() }));

it("só confirma por ação explícita e consome o fragmento", async () => {
  verifyEmail.mockResolvedValueOnce({});
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email#exemplo" });
  expect(verifyEmail).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Confirmar meu e-mail" }));
  expect(verifyEmail).toHaveBeenCalledWith("exemplo");
  expect(await screen.findByText("E-mail confirmado")).toBeVisible();
});

it("orienta quando o link não pode ser usado", async () => {
  verifyEmail.mockRejectedValueOnce({ status: 400 });
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email#expirado" });
  await userEvent.click(screen.getByRole("button", { name: "Confirmar meu e-mail" }));
  expect(await screen.findByText("Link indisponível")).toBeVisible();
});

it("permite solicitar o link no perfil e avisa sobre o intervalo", async () => {
  resendVerification.mockRejectedValueOnce({ status: 429 });
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email" });
  await userEvent.click(screen.getByRole("button", { name: "Enviar link" }));
  expect(await screen.findByText(/Aguarde pelo menos/)).toHaveAttribute("role", "alert");
});

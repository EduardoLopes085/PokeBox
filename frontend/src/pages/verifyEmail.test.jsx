import { act, screen } from "@testing-library/react";
import { Link } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { renderWithProviders } from "../test/renderWithProviders";
import { resendVerification, verificationOptions, verifyEmail } from "../api/auth";
import VerifyEmailPage from "./verifyEmail";

vi.mock("../api/auth", () => ({ verifyEmail: vi.fn(), resendVerification: vi.fn(), verificationOptions: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  verificationOptions.mockResolvedValue(true);
});

it("só confirma por ação explícita e consome o fragmento", async () => {
  verifyEmail.mockResolvedValueOnce({});
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email#exemplo" });
  expect(verifyEmail).not.toHaveBeenCalled();
  await userEvent.click(await screen.findByRole("button", { name: "Confirmar meu e-mail" }));
  expect(verifyEmail).toHaveBeenCalledWith("exemplo");
  expect(await screen.findByText("E-mail confirmado")).toBeVisible();
});

it("orienta quando o link não pode ser usado", async () => {
  verifyEmail.mockRejectedValueOnce({ status: 400 });
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email#expirado" });
  await userEvent.click(await screen.findByRole("button", { name: "Confirmar meu e-mail" }));
  expect(await screen.findByText("Link indisponível")).toBeVisible();
});

it("permite solicitar o link no perfil e avisa sobre o intervalo", async () => {
  resendVerification.mockRejectedValueOnce({ status: 429 });
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email" });
  await userEvent.click(await screen.findByRole("button", { name: "Enviar link" }));
  expect(await screen.findByText(/Aguarde pelo menos/)).toHaveAttribute("role", "alert");
});

it.each(["/confirmar-email", "/confirmar-email#link"])("bloqueia ações desabilitadas em %s", async rota => {
  verificationOptions.mockResolvedValueOnce(false);
  renderWithProviders(<VerifyEmailPage />, { rota });
  expect(screen.getByText("Verificando disponibilidade…")).toBeVisible();
  expect(await screen.findByText("Confirmação indisponível")).toBeVisible();
  expect(screen.queryByRole("button", { name: /Confirmar meu e-mail|Enviar link/ })).toBeNull();
  expect(verifyEmail).not.toHaveBeenCalled();
  expect(resendVerification).not.toHaveBeenCalled();
});

it("permite repetir a consulta e não trata conflito como confirmação", async () => {
  verificationOptions.mockRejectedValueOnce(new Error("offline"));
  resendVerification.mockRejectedValueOnce({ status: 409 });
  renderWithProviders(<VerifyEmailPage />, { rota: "/confirmar-email" });
  await userEvent.click(await screen.findByText("Tentar novamente"));
  await userEvent.click(await screen.findByText("Enviar link"));
  expect(await screen.findByText("Solicitação indisponível")).toBeVisible();
  expect(screen.queryByText("E-mail confirmado")).toBeNull();
});

it("uma resposta atrasada preserva o novo fragmento e exige outra confirmação explícita", async () => {
  const first = Promise.withResolvers();
  verifyEmail.mockReturnValueOnce(first.promise).mockResolvedValueOnce({});
  renderWithProviders(<>
    <Link to="/confirmar-email#segundo">Segundo link</Link>
    <VerifyEmailPage />
  </>, { rota: "/confirmar-email#primeiro" });
  await userEvent.click(await screen.findByText("Confirmar meu e-mail"));
  await userEvent.click(screen.getByText("Segundo link"));
  await act(async () => { first.resolve({}); });
  expect(verifyEmail).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByText("Confirmar meu e-mail"));
  expect(verifyEmail).toHaveBeenLastCalledWith("segundo");
  expect(await screen.findByText("E-mail confirmado")).toBeVisible();
});

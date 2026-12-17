import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../test/renderWithProviders";
import { createAuthService } from "./createAuthService";
import RegisterForm from "./registerForm";

function setup() {
  const post = vi.fn();
  const service = createAuthService({ http: { post }, tokenStore: { get: () => null, set: vi.fn() } });
  renderWithProviders(<RegisterForm />, { service });
  return { post, user: userEvent.setup() };
}

function fill(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function credentials() {
  fill("Nome", "Ash Ketchum");
  fill("Nome de usuário", "ash");
  fill("E-mail", "ash@teste.dev");
  fill("Senha", "aquarela na serra");
  fill("Confirmar senha", "aquarela na serra");
}

const click = (user, name) => user.click(screen.getByRole("button", { name }));

describe("Cadastro por etapas", () => {
  it.each([["Sol7!mar", "Senha aceita"], ["8Q4m!6Tk2#93", "Força estimada da senha: alta"]])(
    "permite avançar com senha válida (%#)", async (password, hint) => {
      const { user } = setup();
      credentials();
      fill("Senha", password);
      fill("Confirmar senha", password);
      expect(screen.getByRole("status", { name: "Força da senha" })).toHaveTextContent(hint);
      await click(user, "Continuar");
      expect(screen.getByLabelText("Cidade")).toHaveFocus();
    }
  );

  it("explica a força da senha sem enviar os dados", async () => {
    const { user, post } = setup();
    credentials();
    fill("Senha", "123456789012345");
    fill("Confirmar senha", "123456789012345");
    expect(screen.getByRole("status", { name: "Força da senha" })).toHaveTextContent("Evite sequências");
    await click(user, "Continuar");
    expect(screen.getByLabelText("Senha")).toHaveFocus();
    fill("Senha", "passarinho no jardim azul");
    expect(screen.getByRole("status", { name: "Força da senha" })).toHaveTextContent("Força estimada da senha: alta");
    expect(post).not.toHaveBeenCalled();
  });

  it("valida as duas etapas antes de tentar criar a conta", async () => {
    const { user, post } = setup();
    await click(user, "Continuar");
    expect(screen.getByLabelText("Nome")).toHaveFocus();
    credentials();
    await click(user, "Continuar");
    expect(screen.getByLabelText("Cidade")).toHaveFocus();
    await click(user, "Criar conta");
    expect(screen.getByText("Informe sua cidade.")).toBeVisible();
    expect(screen.getByText("Selecione a UF.")).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it("preserva os campos ao voltar e envia uma vez, sem máscaras ou confirmação", async () => {
    const { user, post } = setup();
    post.mockRejectedValue({ status: 409 });
    credentials();
    await click(user, "Continuar");
    fill("Cidade", " Fortaleza ");
    fill("UF", "CE");
    await click(user, /Telefone e endereço/);
    fill("Telefone com DDD", "85912345678");
    fill("CEP", "60000000");
    await click(user, "Voltar");
    expect(screen.getByLabelText("Nome de usuário")).toHaveValue("ash");
    await click(user, "Continuar");
    expect(screen.getByLabelText("CEP")).toHaveValue("60000-000");
    await click(user, "Criar conta");
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith("/auth/register", {
      name: "Ash Ketchum", username: "ash", email: "ash@teste.dev", password: "aquarela na serra",
      city: "Fortaleza", state: "CE", phone: "85912345678", cep: "60000000",
    });
    expect(await screen.findByText(/já cadastrado/)).toHaveAttribute("role", "alert");
    await waitFor(() => expect(screen.getByLabelText("Nome de usuário")).toHaveFocus());
  });

  it("reabre a seção privada se um campo inválido foi recolhido", async () => {
    const { user, post } = setup();
    credentials();
    await click(user, "Continuar");
    fill("Cidade", "Fortaleza");
    fill("UF", "CE");
    await click(user, /Telefone e endereço/);
    fill("CEP", "1234");
    await click(user, /Telefone e endereço/);
    await click(user, "Criar conta");
    expect(await screen.findByLabelText("CEP")).toHaveFocus();
    expect(screen.getByLabelText("CEP")).toHaveAccessibleDescription("CEP com 8 dígitos");
    expect(post).not.toHaveBeenCalled();
  });
});

import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import App from "../App";
import { expect, it } from "vitest";
import { CONFIG } from "../config";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { criarSessaoFalsa } from "../test/sessaoFalsa";

import PasswordPage from "./password";

const url = path => CONFIG.apiBaseUrl + "/auth/" + path;
const token = "a".repeat(64);
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = name => userEvent.click(screen.getByRole("button", { name }));

it("solicita a recuperação com resposta genérica e aceita corrigir o endereço", async () => {
  let body;
  server.use(http.post(url("forgot-password"), async ({ request }) => {
    body = await request.json();
    return HttpResponse.json({ success: true }, { status: 202 });
  }));
  renderWithProviders(<PasswordPage mode="forgot" />);
  change("E-mail", "ana@example.test");
  await click("Enviar link");
  expect(await screen.findByText(/Se houver uma conta/)).toBeVisible();
  expect(body).toEqual({ email: "ana@example.test" });
  await click("Usar outro e-mail");
  expect(screen.getByLabelText("E-mail")).toBeVisible();
});

it("valida a nova senha e confirmação antes de enviar o fragmento e trata link vencido", async () => {
  let body;
  server.use(http.post(url("reset-password"), async ({ request }) => {
    body = await request.json();
    return HttpResponse.json({ error: "Expirou" }, { status: 400 });
  }));
  renderWithProviders(<PasswordPage mode="reset" />, { rota: "/redefinir-senha#" + token });
  change("Nova senha", "12345678");
  change("Confirmar nova senha", "outra senha");
  await click("Salvar nova senha");
  expect(screen.getByLabelText("Nova senha")).toHaveFocus();
  change("Nova senha", "Uma frase longa");
  await click("Salvar nova senha");
  expect(screen.getByLabelText("Confirmar nova senha")).toHaveFocus();
  expect(body).toBeUndefined();
  change("Confirmar nova senha", "Uma frase longa");
  await click("Salvar nova senha");
  expect(await screen.findByText("Link indisponível")).toBeVisible();
  expect(body).toEqual({ token, newPassword: "Uma frase longa" });
  expect(screen.getByRole("link", { name: "Solicitar novo link" })).toHaveAttribute("href", "/esqueci-senha");
});

it("mantém a sessão em erro e leva ao login após alterar pelo perfil", async () => {
  const service = criarSessaoFalsa();
  server.use(http.patch(url("change-password"), async ({ request }) => {
    const body = await request.json();
    return body.currentPassword === "antiga" ? HttpResponse.json({ success: true }) :
      HttpResponse.json({ error: "Senha atual incorreta." }, { status: 403 });
  }));
  renderWithProviders(<App />, { service, rota: "/alterar-senha" });
  await screen.findByLabelText("Senha atual");
  change("Senha atual", "errada");
  change("Nova senha", "Uma frase longa");
  change("Confirmar nova senha", "Uma frase longa");
  await click("Alterar senha");
  expect(await screen.findByText("Senha atual incorreta.")).toBeVisible();
  expect(service.getSession()).toBeTruthy();
  change("Senha atual", "antiga");
  await click("Alterar senha");
  expect(await screen.findByText("Senha alterada. Entre com a nova senha.")).toBeVisible();
  expect(service.getSession()).toBeNull();
});

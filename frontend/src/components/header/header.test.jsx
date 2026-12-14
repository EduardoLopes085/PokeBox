import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http as rota, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../config";
import { renderWithProviders } from "../../test/renderWithProviders";
import { criarSessaoFalsa } from "../../test/sessaoFalsa";
import { server } from "../../test/server";
import Header from "./header";

const url = (caminho) => `${CONFIG.apiBaseUrl}${caminho}`;

function apiDasPendencias(quantidade = 1, trocas = 0) {
  const pedidos = [];
  server.use(
    rota.get(url("/offers/me"), () => {
      pedidos.push("offers");
      return HttpResponse.json({ success: true, data: { sent: [], received: Array.from({ length: quantidade }, (_, id) => ({ id, onHold: false })) } });
    }),
    rota.get(url("/trades/me"), () => {
      pedidos.push("trades");
      const sent = Array.from({ length: trocas }, (_, id) => ({ id, status: "PROPOSED", proposerConfirmedAt: null }));
      return HttpResponse.json({ success: true, data: { sent, received: [] } });
    })
  );
  return pedidos;
}

const navegacao = () => screen.getByRole("navigation", { name: "Navegação principal" });

describe("Header", () => {
  it("sem sessão mostra todos os links, sem selos, e não busca pendências", async () => {
    const pedidos = apiDasPendencias();
    renderWithProviders(<Header />, { service: criarSessaoFalsa(null) });

    const nav = navegacao();
    expect(within(nav).getByRole("group", { name: "Explorar" })).toBeInTheDocument();
    expect(within(nav).getByRole("group", { name: "Minha área" })).toBeInTheDocument();
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Início",
      "Cartas",
      "Marketplace",
      "Coleção",
      "Wishlist",
      "Meus anúncios",
      "Propostas",
      "Trocas",
    ]);
    expect(within(nav).getByRole("link", { name: "Propostas" })).toHaveAttribute("href", "/propostas");
    expect(screen.getByRole("link", { name: "Entrar" })).toBeInTheDocument();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(pedidos).toEqual([]);
  });

  it("com sessão mostra os dois grupos e o selo de propostas", async () => {
    apiDasPendencias();
    renderWithProviders(<Header />);

    const minhaArea = within(navegacao()).getByRole("group", { name: "Minha área" });
    expect(within(minhaArea).getAllByRole("link").map((link) => link.textContent.replace(/\d+$/, ""))).toEqual([
      "Coleção",
      "Wishlist",
      "Meus anúncios",
      "Propostas",
      "Trocas",
    ]);
    expect(await within(minhaArea).findByRole("link", { name: "Propostas, 1 aguardando resposta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu da conta de Ash Ketchum" })).toBeInTheDocument();
  });

  it("limita o selo visual e preserva a contagem completa e o destino com filtros", async () => {
    apiDasPendencias(104, 2);
    renderWithProviders(<Header />);
    const propostas = await screen.findByRole("link", { name: "Propostas, 104 aguardando resposta" });
    expect(propostas).toHaveTextContent("99+");
    expect(propostas).toHaveAttribute("href", "/propostas?aba=recebidas&status=PROPOSED");
    const menu = screen.getByRole("button", { name: "Abrir menu" });
    expect(menu).toHaveAccessibleDescription(/Propostas aguardando resposta: 104. Trocas aguardando confirmação: 2/);
    const trocas = screen.getByRole("link", { name: "Trocas, 2 esperando sua confirmação" });
    expect(trocas).toHaveAttribute("href", "/trocas?aba=enviadas&status=PROPOSED");
    await userEvent.click(menu);
    expect(menu).not.toHaveTextContent("99+");
    await userEvent.click(within(navegacao()).getByRole("link", { name: "Meus anúncios" }));
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(within(navegacao()).getByRole("link", { name: "Meus anúncios" })).toHaveAttribute("aria-current", "page");
  });

  it("marca o link da página atual com aria-current, e Início só na raiz", () => {
    apiDasPendencias();
    renderWithProviders(<Header />, { rota: "/marketplace?page=2" });

    const nav = navegacao();
    expect(within(nav).getByRole("link", { name: "Marketplace" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Cartas" })).not.toHaveAttribute("aria-current");
  });

  it("fecha a navegação móvel com Escape e devolve o foco ao botão", async () => {
    renderWithProviders(<Header />, { service: criarSessaoFalsa(null) });
    const menu = screen.getByRole("button", { name: "Abrir menu" });
    await userEvent.click(menu);
    within(navegacao()).getByRole("link", { name: "Cartas" }).focus();
    await userEvent.keyboard("{Escape}");
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveFocus();
  });

  it("marca Início na raiz", () => {
    apiDasPendencias();
    renderWithProviders(<Header />, { service: criarSessaoFalsa(null) });

    expect(within(navegacao()).getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  });

  it("marca Propostas mesmo quando o link leva filtros na URL", async () => {
    apiDasPendencias();
    renderWithProviders(<Header />, { rota: "/propostas" });

    const propostas = await within(navegacao()).findByRole("link", { name: "Propostas, 1 aguardando resposta" });
    expect(propostas).toHaveAttribute("aria-current", "page");
  });
});

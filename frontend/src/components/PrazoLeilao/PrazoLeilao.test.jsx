import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FormNovoAnuncio from "../FormNovoAnuncio/FormNovoAnuncio";
import PrazoLeilao from "./PrazoLeilao";

afterEach(() => vi.useRealTimers());

it("alterna entre troca direta e leilão sem reaproveitar quantidade ou duração indevidas", () => {
  const criar = vi.fn();
  render(<FormNovoAnuncio onCriar={criar} disponivel={5} />);
  fireEvent.change(screen.getByLabelText("Quantidade para troca"), { target: { value: 4 } });
  fireEvent.click(screen.getByLabelText("Leilão"));
  expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  fireEvent.click(screen.getByLabelText("72 h"));
  fireEvent.click(screen.getByText("Publicar leilão"));
  expect(criar).toHaveBeenLastCalledWith({ quantity: 1, auctionHours: 72 });
  fireEvent.click(screen.getByLabelText("Troca direta"));
  fireEvent.click(screen.getByText("Criar anúncio"));
  expect(criar).toHaveBeenLastCalledWith({ quantity: 4 });
});

it("muda o prazo mostrado sem recarregar e não cria janela de escolha sem ofertas", () => {
  vi.useFakeTimers();
  const anuncio = {
    auctionEndsAt: new Date(Date.now() + 1000).toISOString(),
    auctionDecisionEndsAt: new Date(Date.now() + 86401000).toISOString(),
    auctionBidCount: 1,
    status: "ACTIVE",
  };
  const { rerender } = render(<PrazoLeilao anuncio={anuncio} />);
  expect(screen.getByRole("timer")).toHaveTextContent("00:00:01");
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getByText("Leilão em escolha")).toBeInTheDocument();
  expect(screen.getByRole("timer")).toHaveTextContent("24:00:00");
  rerender(<PrazoLeilao anuncio={{ ...anuncio, auctionBidCount: 0 }} />);
  expect(screen.getByText("Leilão encerrado")).toBeInTheDocument();
  expect(screen.queryByRole("timer")).not.toBeInTheDocument();
});

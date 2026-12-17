import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AuthShowcase from "./AuthShowcase";

describe("Apresentação no acesso", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    ["login", "Antes de trocar", "De volta", "anúncios hoje"],
    ["register", "Seu fichário", "Viu uma carta", "às repetidas"],
  ])("alterna os temas de %s com o mouse sobre o painel", (mode, first, second, third) => {
    vi.useFakeTimers();
    render(<AuthShowcase mode={mode} />);
    const title = () => screen.getByRole("heading");
    const tick = () => act(() => vi.advanceTimersByTime(6500));
    fireEvent.mouseEnter(screen.getByRole("region"));
    expect(title()).toHaveTextContent(first);
    tick();
    expect(title()).toHaveTextContent(second);
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(title()).toHaveTextContent(third);
    tick();
    expect(title()).toHaveTextContent(first);
    fireEvent.click(screen.getByRole("button", { name: "Pausar slides" }));
    tick();
    expect(title()).toHaveTextContent(first);
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir slides" }));
    tick();
    expect(title()).toHaveTextContent(second);
  });

  it("reinicia o intervalo ao voltar para a aba", () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(<AuthShowcase />);
    act(() => vi.advanceTimersByTime(6500));
    expect(screen.getByRole("heading")).toHaveTextContent("Antes de trocar");
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(6500));
    expect(screen.getByRole("heading")).toHaveTextContent("De volta");
  });
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AuthShowcase from "./AuthShowcase";

describe("Apresentação no acesso", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("avança, pausa na navegação manual e retoma sob demanda", () => {
    vi.useFakeTimers();
    render(<AuthShowcase />);
    const title = () => screen.getByRole("heading");
    expect(title()).toHaveTextContent("Sua coleção");
    act(() => vi.advanceTimersByTime(8500));
    expect(title()).toHaveTextContent("De olho naquela");
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    act(() => vi.advanceTimersByTime(8500));
    expect(title()).toHaveTextContent("Suas repetidas");
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir slides" }));
    act(() => vi.advanceTimersByTime(8500));
    expect(title()).toHaveTextContent("Sua coleção");
  });

  it("respeita movimento reduzido e mantém os controles disponíveis", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    render(<AuthShowcase />);
    expect(screen.getByRole("button", { name: "Reproduzir slides" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Slide anterior" }));
    expect(screen.getByRole("heading")).toHaveTextContent("Suas repetidas");
  });
});

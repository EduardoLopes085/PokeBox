import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TradeSafetyDialog from "./TradeSafetyDialog";

const advance = (ms) => act(() => vi.advanceTimersByTime(ms));
const toggle = () => fireEvent.click(screen.getByRole("checkbox"));
const button = () => screen.getByRole("button", { name: /Aguarde|Confirmar e enviar/ });

describe("Tempo de leitura do aviso", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("só libera após cinco segundos e enquanto a declaração estiver marcada", () => {
    const onConfirm = vi.fn();
    render(<TradeSafetyDialog onConfirm={onConfirm} />);
    toggle();
    advance(4999);
    expect(button()).toBeDisabled();
    fireEvent.click(button());
    expect(onConfirm).not.toHaveBeenCalled();
    advance(1);
    expect(button()).toBeEnabled();
    toggle();
    expect(button()).toBeDisabled();
    toggle();
    fireEvent.click(button());
    expect(onConfirm).toHaveBeenCalledWith({ confirmed: true, version: 1 });
  });

  it("desconta somente o tempo visível e mantém a fração de segundo ao retornar", () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    render(<TradeSafetyDialog />);
    toggle();
    advance(1250);
    hidden.mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    advance(9000);
    expect(button()).toHaveTextContent("Aguarde 4 s");
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    advance(3749);
    expect(button()).toBeDisabled();
    advance(1);
    expect(button()).toBeEnabled();
  });

  it("descarta a contagem anterior ao fechar e reabrir", () => {
    const { unmount } = render(<TradeSafetyDialog />);
    advance(4000);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    render(<TradeSafetyDialog />);
    advance(1000);
    expect(button()).toHaveTextContent("Aguarde 4 s");
  });
});

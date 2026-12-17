import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { criarSessaoFalsa } from "../../test/sessaoFalsa";
import BannerSwiper from "./BannerSwiper";

describe("BannerSwiper", () => {
  it("avança mesmo com o ponteiro parado sobre o banner", () => {
    vi.useFakeTimers();
    try {
      const { container } = renderWithProviders(<BannerSwiper />);
      const next = vi.spyOn(container.querySelector(".swiper").swiper, "slideNext");
      fireEvent.pointerEnter(screen.getByRole("region"), { pointerType: "mouse" });
      act(() => vi.advanceTimersByTime(5000));
      expect(next).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("permite pausar e retomar e limita o foco ao destaque ativo", async () => {
    renderWithProviders(<BannerSwiper />);
    expect(screen.getByText("Ver marketplace").closest("article")).toHaveAttribute("inert");
    await userEvent.click(screen.getByRole("button", { name: "Pausar destaques" }));
    await userEvent.click(screen.getByRole("button", { name: "Retomar destaques" }));
    expect(screen.getByRole("button", { name: "Pausar destaques" })).toBeInTheDocument();
  });

  it("deslogado, todos os botões levam a páginas públicas", () => {
    renderWithProviders(<BannerSwiper />, { service: criarSessaoFalsa(null) });

    expect(screen.getAllByRole("link", { name: "Explorar cartas" })[0]).toHaveAttribute("href", "/catalogo");
    expect(screen.getAllByRole("link", { name: "Ver marketplace" })[0]).toHaveAttribute("href", "/marketplace");
    expect(screen.getAllByRole("link", { name: "Explorar o catálogo" })[0]).toHaveAttribute("href", "/catalogo");
  });
});

import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Link } from "react-router-dom";

import "swiper/css";

import styles from "./BannerSwiper.module.css";
import batalhaDesktop from "../../assets/banners/batalha-desktop.webp";
import batalhaMobile414 from "../../assets/banners/batalha-mobile-414.webp";
import batalhaMobile720 from "../../assets/banners/batalha-mobile-720.webp";
import batalhaMobile828 from "../../assets/banners/batalha-mobile-828.webp";
import expansoesDesktop from "../../assets/banners/expansoes-desktop.webp";
import expansoesMobile414 from "../../assets/banners/expansoes-mobile-414.webp";
import expansoesMobile720 from "../../assets/banners/expansoes-mobile-720.webp";
import expansoesMobile828 from "../../assets/banners/expansoes-mobile-828.webp";

import useSlideshow from "../../hooks/useSlideshow";

const banners = [
  {
    id: 1,
    titulo: "Encontre sua próxima raridade",
    descricao: "Troque suas cartas repetidas com outros colecionadores de Pokémon TCG.",
    textoBotao: "Explorar cartas",
    link: "/catalogo",
    imagemDesktop: "/images/colecionismo-desktop.07e778d6.webp",
    imagemMobile: "/images/colecionismo-mobile-414.cae4a660.webp 414w, /images/colecionismo-mobile-720.c4eca08e.webp 720w, /images/colecionismo-mobile-828.eefd34cc.webp 828w",
    alt: "Banner promocional de cartas raras de Pokémon TCG",
  },
  {
    id: 2,
    titulo: "Troque suas cartas repetidas.",
    descricao:
      "Anuncie o que sobra na sua coleção e encontre quem tem o que você procura.",
    textoBotao: "Ver marketplace",
    link: "/marketplace",
    imagemDesktop: batalhaDesktop,
    imagemMobile: `${batalhaMobile414} 414w, ${batalhaMobile720} 720w, ${batalhaMobile828} 828w`,
    alt: "Banner promocional de troca de cartas repetidas",
  },
  {
    id: 3,
    titulo: "Todas as cartas em um só lugar",
    descricao: "Busque qualquer carta de Pokémon TCG e monte sua coleção e sua wishlist.",
    textoBotao: "Explorar o catálogo",
    link: "/catalogo",
    imagemDesktop: expansoesDesktop,
    imagemMobile: `${expansoesMobile414} 414w, ${expansoesMobile720} 720w, ${expansoesMobile828} 828w`,
    alt: "Banner do catálogo de cartas de Pokémon TCG",
  },
];

export default function BannerSwiper() {
  const slider = useRef(null);
  const [active, setActive] = useState(0);
  const { paused, reduced, toggle, focusHandlers } = useSlideshow(active, 5000, () => slider.current?.slideNext());

  return (
    <section
      className={styles.bannerSection}
      aria-label="Destaques da PokeBox"
    >
      <Swiper
        className={styles.swiper}
        onSwiper={(swiper) => { slider.current = swiper; }}
        onSlideChange={(swiper) => setActive(swiper.realIndex)}
        slidesPerView={1}
        loop={true}
        speed={reduced ? 0 : 420}
      >
        {banners.map((banner, index) => (
          <SwiperSlide key={banner.id}>
            <article className={styles.banner} inert={active !== index}>
              <picture className={styles.bannerPicture}>
                <source
                  media="(max-width: 768px)"
                  srcSet={banner.imagemMobile}
                  sizes="100vw"
                  width={720}
                  height={866}
                />

                <img
                  className={styles.bannerImage}
                  src={banner.imagemDesktop}
                  width={1920}
                  height={600}
                  alt={banner.alt}
                  data-lcp-image={banner.id === 1 ? "true" : undefined}
                  fetchPriority={banner.id === 1 ? "high" : "auto"}
                  loading={banner.id === 1 ? "eager" : "lazy"}
                />
              </picture>

              <div className={styles.bannerContent}>
                <h1 className={styles.bannerTitle}>
                  {banner.titulo}
                </h1>

                <p className={styles.bannerDescription}>
                  {banner.descricao}
                </p>

                <Link
                  to={banner.link}
                  {...focusHandlers}
                  className={styles.bannerButton}
                >
                  {banner.textoBotao}
                </Link>
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
      <div className={styles.controls}>
        {banners.map((banner, index) => (
          <button
            key={banner.id}
            type="button"
            className={styles.indicator}
            aria-current={active === index ? "true" : undefined}
            aria-label={`Mostrar destaque ${index + 1} de ${banners.length}: ${banner.titulo}`}
            {...focusHandlers}
            onClick={() => slider.current?.slideToLoop(index)}
          />
        ))}
        <button
          type="button"
          aria-label={paused ? "Retomar destaques" : "Pausar destaques"}
          onClick={toggle}
        >
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}

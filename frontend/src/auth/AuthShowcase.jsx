import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowRightLeft, Heart, Pause, Play } from "lucide-react";
import useSlideshow from "../hooks/useSlideshow";
import bulbasaur from "../assets/cards/151-166.webp";
import ivysaur from "../assets/cards/151-167.webp";
import charmander from "../assets/cards/151-168.webp";
import charmeleon from "../assets/cards/151-169.webp";
import squirtle from "../assets/cards/151-170.webp";
import wartortle from "../assets/cards/151-171.webp";
import pikachu from "../assets/cards/151-173.webp";
import psyduck from "../assets/cards/151-175.webp";
import poliwhirl from "../assets/cards/151-176.webp";
import venusaurEx from "../assets/cards/151-198.webp";
import charizardEx from "../assets/cards/151-199.webp";
import blastoiseEx from "../assets/cards/151-200.webp";
import mew from "../assets/cards/paf-232.webp";
import blastoise from "../assets/cards/blastoise.webp";
import venusaur from "../assets/cards/venasaur.webp";

function cards(...sources) {
  return sources.map(src => <img key={src} src={src} alt="" />);
}

const login = [
  {
    topic: "Novidade nas trocas",
    title: "Antes de trocar,", accent: "um lembrete.",
    text: "Agora, antes de enviar uma proposta, você recebe dicas para combinar um encontro em local público.",
    scene: <div>{cards(pikachu)}</div>,
    art: "protector",
  },
  {
    topic: "Minhas propostas",
    title: "De volta à", accent: "mesa de trocas.",
    text: "Confira as propostas que chegaram e veja como estão as que você enviou.",
    scene: cards(venusaurEx, charizardEx, blastoiseEx),
    art: "fan",
  },
  {
    topic: "Marketplace",
    title: "Já olhou os", accent: "anúncios hoje?",
    text: "Procure pelo nome da carta e veja quem está oferecendo aquela que faltou na última busca.",
    scene: cards(charmander, psyduck, poliwhirl, bulbasaur, squirtle),
    art: "display-case",
  },
];

const register = [
  {
    topic: "Coleção",
    title: "Seu fichário,", accent: "sempre à mão.",
    text: "Registre as cartas que você tem e consulte suas repetidas sem tirar nada do fichário.",
    scene: (
      <div className="album">
        <div className="sleeves">{cards(bulbasaur, ivysaur, charmander, charmeleon)}</div>
        <div className="rings"><i /><i /><i /></div>
        <div className="sleeves">{cards(squirtle, wartortle, pikachu, psyduck)}</div>
      </div>
    ),
    art: "binder",
  },
  {
    topic: "Wishlist",
    title: "Viu uma carta", accent: "que quer ter?",
    text: "Salve na wishlist e leve sua lista de desejos para a próxima troca.",
    scene: <div>{cards(mew)}<Heart /></div>,
    art: "wish",
  },
  {
    topic: "Trocas",
    title: "Dê outro destino", accent: "às repetidas.",
    text: "Anuncie as cartas que estão sobrando e escolha a proposta que mais combina com sua coleção.",
    scene: <><img src={blastoise} alt="" /><ArrowRightLeft /><img src={venusaur} alt="" /></>,
    art: "swap",
  },
];

export default function AuthShowcase({ mode = "login" }) {
  const slides = mode === "register" ? register : login;
  const [index, setIndex] = useState(0);
  const { paused, toggle, focusHandlers } = useSlideshow(index, 6500, () => move(index + 1));

  function move(target) {
    setIndex((target + slides.length) % slides.length);
  }

  return (
    <section className="showcase" aria-label="Conheça o PokeBox" aria-roledescription="carrossel">
      <div className="slides" aria-live={paused ? "polite" : "off"}>
        {slides.map(({ topic, title, accent, text, scene, art }, position) => (
          <div key={topic} className="spread" aria-hidden={position !== index}>
            <div className="copy">
              <div className="topic">{topic}</div>
              <h2>{title} <em>{accent}</em></h2>
              <p>{text}</p>
            </div>
            <div className={`art ${art}`} aria-hidden="true">{scene}</div>
          </div>
        ))}
      </div>
      <div className="controls">
        <button type="button" {...focusHandlers} aria-label="Slide anterior" onClick={() => move(index - 1)}><ArrowLeft /></button>
        <div className="steps">
          {slides.map(({ topic }, i) => (
            <button key={topic} type="button" {...focusHandlers} aria-label={`Mostrar slide de ${topic}`}
              aria-current={i === index ? "true" : undefined} onClick={() => move(i)} />
          ))}
        </div>
        <button type="button" {...focusHandlers} aria-label="Próximo slide" onClick={() => move(index + 1)}><ArrowRight /></button>
        <button type="button" className="pause" aria-label={paused ? "Reproduzir slides" : "Pausar slides"} onClick={toggle}>
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
    </section>
  );
}

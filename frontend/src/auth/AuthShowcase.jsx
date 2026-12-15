import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowRightLeft, Heart, Layers, Pause, Play } from "lucide-react";
import charizard from "../assets/cards/charizard.webp";
import blastoise from "../assets/cards/blastoise.webp";
import venusaur from "../assets/cards/venasaur.webp";

const slides = [
  {
    title: "Sua coleção,", accent: "carta por carta.",
    text: "Registre suas cartas, acompanhe as repetidas e escolha quais quer trocar.",
    topic: "Coleção", Icon: Layers, cards: [venusaur, charizard, blastoise],
  },
  {
    title: "De olho naquela", accent: "carta rara?",
    text: "Salve suas favoritas na wishlist e encontre anúncios no marketplace.",
    topic: "Wishlist", Icon: Heart, cards: [charizard, blastoise, venusaur],
  },
  {
    title: "Suas repetidas", accent: "valem uma troca.",
    text: "Anuncie cartas, compare propostas e confirme a troca quando receber as suas.",
    topic: "Trocas", Icon: ArrowRightLeft, cards: [blastoise, venusaur, charizard],
  },
];

export default function AuthShowcase() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stopMotion = event => { if (event.matches) setPaused(true); };
    preference.addEventListener("change", stopMotion);
    return () => preference.removeEventListener("change", stopMotion);
  }, []);

  useEffect(() => {
    if (paused || hover) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex(current => (current + 1) % slides.length);
    }, 8500);
    return () => clearInterval(timer);
  }, [paused, hover]);

  function move(target) {
    setPaused(true);
    setIndex((target + slides.length) % slides.length);
  }

  return (
    <section className="showcase" aria-label="Conheça o PokeBox" aria-roledescription="carrossel"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={event => { if (event.target.matches(":focus-visible")) setPaused(true); }}>
      <div className="slides" aria-live={paused ? "polite" : "off"}>
        {slides.map(({ topic, title, accent, text, Icon, cards }, position) => (
          <div key={topic} className="spread" aria-hidden={position !== index}>
            <div className="copy">
              <div className="topic"><Icon size={18} aria-hidden="true" />{topic}</div>
              <h2>{title} <em>{accent}</em></h2>
              <p>{text}</p>
            </div>
            <div className="art" aria-hidden="true">
              {cards.map(src => <img key={src} src={src} alt="" />)}
            </div>
          </div>
        ))}
      </div>
      <div className="controls">
        <button type="button" aria-label="Slide anterior" onClick={() => move(index - 1)}><ArrowLeft /></button>
        <div className="steps">
          {slides.map(({ topic }, i) => (
            <button key={topic} type="button" aria-label={`Mostrar slide de ${topic}`}
              aria-current={i === index ? "true" : undefined} onClick={() => move(i)} />
          ))}
        </div>
        <button type="button" aria-label="Próximo slide" onClick={() => move(index + 1)}><ArrowRight /></button>
        <button type="button" className="pause" aria-label={paused ? "Reproduzir slides" : "Pausar slides"}
          onClick={() => { setHover(false); setPaused(!paused); }}>
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
    </section>
  );
}

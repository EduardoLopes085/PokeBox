import completa from "../../assets/logo/logo-completa-2x.webp";
import simbolo from "../../assets/logo/logo-simbolo.webp";
import styles from "./Logo.module.css";

export default function Logo({
  variante = "completa",
  tamanho = 32,
  decorativa = false,
}) {
  const src = variante === "simbolo" ? simbolo : completa;
  const largura = variante === "simbolo"
    ? Math.round(tamanho * 191 / 200)
    : Math.round(tamanho * 340 / 96);

  return (
    <img
      className={styles.logo}
      src={src}
      width={largura}
      height={tamanho}
      alt={decorativa ? "" : "PokeBox"}
    />
  );
}

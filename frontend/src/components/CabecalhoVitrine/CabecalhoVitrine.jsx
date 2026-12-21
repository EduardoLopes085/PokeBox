import s from "../../styles/vitrine.module.css";

export default function CabecalhoVitrine({ titulo, descricao, controles, nota }) {
  return (
    <div className={s.fixos}>
      <header className={s.cabecalho}>
        <h1>{titulo}</h1>
        {descricao && <p>{descricao}</p>}
      </header>
      {controles}
      {nota && <p className={s.ajudaLocalidade}>{nota}</p>}
    </div>
  );
}

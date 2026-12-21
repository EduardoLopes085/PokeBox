import FiltrosCatalogo from "../FiltrosCatalogo/FiltrosCatalogo";
import s from "../../styles/vitrine.module.css";
import { IDIOMAS } from "../../utils/idioma";

export default function ControlesCatalogo({ lang, ordenacao, opcoes, filtros, trocarIdioma, ordenar, atualizar, limparFiltros }) {
  return (
    <div className={`${s.barra} ${s.catalogControls}`}>
      <label className={`${s.campo} ${s.campoIdioma}`}>
        Idioma
        <select value={lang} onChange={(evento) => trocarIdioma(evento.target.value)}>
          {Object.entries(IDIOMAS).map(([codigo, nome]) => <option key={codigo} value={codigo}>{nome}</option>)}
        </select>
      </label>
      <label className={`${s.campo} ${s.campoCatalogoOrdenacao}`}>
        Ordenar por
        <select value={ordenacao} onChange={(evento) => ordenar(evento.target.value)}>
          <option value="relevance">Relevância</option>
          <option value="name-asc">Nome: A–Z</option>
          <option value="name-desc">Nome: Z–A</option>
          <option value="recent">Mais recentes</option>
          <option value="traded">Mais trocadas</option>
          <option value="wanted">Mais desejadas</option>
        </select>
      </label>
      <FiltrosCatalogo
        variante="barra"
        opcoes={opcoes}
        filtros={filtros}
        onAlterar={(campo, valor) => atualizar({ [campo]: valor })}
        onLimpar={limparFiltros}
        onAplicar={atualizar}
      />
    </div>
  );
}

import FiltrosMarketplace from "../FiltrosMarketplace/FiltrosMarketplace";
import s from "../../styles/vitrine.module.css";
import { ORDENACOES } from "../../utils/rotulos";
import { UFS } from "../../utils/perfil";

export default function ControlesMarketplace({ sort, filtros, sessao, painel, raridades, atualizar, limparFiltros }) {
  return (
    <div className={s.barra}>
      <label className={`${s.campo} ${s.campoOrdenacao}`}>
        Ordenar por
        <select value={sort} onChange={(evento) => atualizar({ sort: evento.target.value })}>
          <option value="">{ORDENACOES.recent}</option>
          <option value="oldest">{ORDENACOES.oldest}</option>
          <option value="name">{ORDENACOES.name}</option>
        </select>
      </label>
      <div className={s.localidade}>
        <label className={`${s.campo} ${s.campoEstado}`}>
          Estado (UF)
          <select value={filtros.state} onChange={(evento) => atualizar({ state: evento.target.value, city: "" })}>
            <option value="">Todas as UFs</option>
            {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
          </select>
        </label>
        <label className={`${s.campo} ${s.campoCidade}`}>
          Cidade
          <input
            type="search"
            value={filtros.city}
            placeholder={filtros.state ? "Todas as cidades" : "Selecione uma UF"}
            maxLength={100}
            disabled={!filtros.state}
            onChange={(evento) => atualizar({ city: evento.target.value })}
          />
        </label>
        {sessao?.user?.city && sessao?.user?.state && (
          <button type="button" className={s.usarMinhaCidade} onClick={() => atualizar({ city: sessao.user.city, state: sessao.user.state })}>
            Minha cidade
          </button>
        )}
      </div>
      <FiltrosMarketplace
        variante="barra"
        filtros={painel}
        raridades={raridades}
        logado={Boolean(sessao)}
        onAlterar={(campo, valor) => atualizar({ [campo]: valor })}
        onLimpar={limparFiltros}
        onAplicar={atualizar}
      />
    </div>
  );
}

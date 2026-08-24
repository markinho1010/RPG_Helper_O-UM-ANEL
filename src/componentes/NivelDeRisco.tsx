/**
 * Consequencias do Fracasso (p. 130-131).
 *
 * O Historiador declara o Risco ANTES da jogada, e a ferramenta mostra o que
 * uma falha significa naquele nivel — com os exemplos do livro. Fica colada na
 * rolagem do Historiador porque e ali que a decisao acontece.
 */
import historiador from '../catalogo/historiador.json'
import './nivel-risco.css'

export const NIVEIS_DE_RISCO = historiador.niveisDeRisco
export type IdRisco = (typeof NIVEIS_DE_RISCO)[number]['id']

export function riscoPorId(id: IdRisco) {
  return NIVEIS_DE_RISCO.find((n) => n.id === id) ?? NIVEIS_DE_RISCO[0]
}

export default function NivelDeRisco({
  escolhido,
  aoEscolher,
}: {
  escolhido: IdRisco
  aoEscolher: (id: IdRisco) => void
}) {
  const risco = riscoPorId(escolhido)

  return (
    <section className="painel risco">
      <header>
        <h3>Consequências do Fracasso</h3>
        <span className="direita">declare antes da jogada</span>
      </header>

      <div className="risco-botoes">
        {NIVEIS_DE_RISCO.map((n) => (
          <button
            key={n.id}
            className={`risco-botao ${n.id} ${escolhido === n.id ? 'ativa' : ''}`}
            onClick={() => aoEscolher(n.id as IdRisco)}
          >
            <strong>{n.nome}</strong>
            <span>{n.consequencia}</span>
          </button>
        ))}
      </div>

      {risco.aviso && (
        <p className="risco-aviso">{historiador.avisoObrigatorio}</p>
      )}

      <p className="risco-explicacao">{risco.oQueAcontece}</p>

      <details className="risco-exemplos">
        <summary>Exemplos do livro</summary>
        <h4>Ações desse nível</h4>
        <ul>
          {risco.exemplosAcao.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <h4>Como a falha pode sair</h4>
        <ul>
          {risco.exemplosConsequencia.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </details>
    </section>
  )
}

/** Faixa mostrada junto do resultado quando a jogada do Historiador falha. */
export function ConsequenciaDaFalha({ risco }: { risco: IdRisco }) {
  const n = riscoPorId(risco)
  return (
    <div className={`consequencia ${n.id}`}>
      <strong>{n.consequencia}</strong>
      <p>{n.oQueAcontece}</p>
      <p className="tenue">
        Ex.: {n.exemplosConsequencia[0]}
      </p>
    </div>
  )
}

/**
 * Os quatro papeis da Jornada, do lado do jogador.
 *
 * Quem cobre um papel e quem rola quando o evento cai sobre ele — e na hora o
 * jogador costuma nao saber nem que perícia e a dele. O cartao junta as tres
 * coisas: o que o papel faz, com que perícia se resolve, e quem da Companhia
 * esta nele.
 *
 * O app do jogador nao ve os outros herois (a mesa dele e local), entao a
 * coluna de "quem esta fazendo" so aparece quando ha companhia para mostrar —
 * no painel do Historiador, ou quando o proprio jogador tem mais de um herói.
 */
import { useMesa } from '../nucleo/mesa'
import { nomeDaPericia, numeroAlvo, atributoDaPericia } from '../nucleo/regras'
import type { PapelJornada, Personagem } from '../nucleo/tipos'
import tabelas from '../catalogo/tabelas.json'
import { Envolver } from './Ajuda'
import { descricaoDaPericia } from '../nucleo/regras'
import './papeis-viagem.css'

const PAPEIS = tabelas.papeisJornada

export default function PapeisDeViagem({
  heroi,
  aoEscolher,
}: {
  /** O herói desta ficha. Recebe destaque no papel que estiver cobrindo. */
  heroi?: Personagem | null
  /** Quando dado, o jogador pode assumir o papel daqui mesmo. */
  aoEscolher?: (papel: PapelJornada | null) => void
}) {
  const { mesa } = useMesa()
  const companhia = mesa?.personagens ?? []

  return (
    <section className="painel">
      <header>
        <h3>Papéis da Jornada</h3>
        <span className="direita">quem cobre o papel é quem rola</span>
      </header>

      <p className="tenue" style={{ marginTop: 0 }}>
        Numa viagem, cada evento cai sobre um papel — e é o herói que o cobre quem faz o teste.
        Combine com a mesa quem fica com o quê antes de partir.
      </p>

      <div className="grade-papeis">
        {PAPEIS.map((papel) => {
          const id = papel.id as PapelJornada
          const pericia = papel.pericia as Parameters<typeof nomeDaPericia>[0]
          const cobrindo = companhia.filter((p) => p.papelJornada === id)
          const souEu = heroi?.papelJornada === id

          return (
            <article key={papel.id} className={`cartao-papel ${souEu ? 'meu' : ''}`}>
              <div className="cartao-papel-topo">
                <strong>{papel.nome}</strong>
                {papel.unico && <span className="papel-unico">só um</span>}
              </div>

              <p className="papel-funcao">{papel.funcao}</p>

              <Envolver
                titulo={nomeDaPericia(pericia)}
                texto={descricaoDaPericia(pericia)}
                regra={
                  heroi
                    ? `Você joga contra NA ${numeroAlvo(heroi, atributoDaPericia(pericia))}, com ${
                        heroi.pericias[pericia].nivel
                      } Dado(s) de Sucesso.`
                    : 'O Número Alvo sai do Atributo que governa a perícia.'
                }
                className="papel-pericia"
              >
                Resolve com <strong>{nomeDaPericia(pericia)}</strong>
                {heroi && (
                  <span className="papel-reserva">
                    {heroi.pericias[pericia].nivel}d · NA{' '}
                    {numeroAlvo(heroi, atributoDaPericia(pericia))}
                  </span>
                )}
              </Envolver>

              <div className="papel-quem">
                {cobrindo.length > 0 ? (
                  cobrindo.map((p) => (
                    <span key={p.id} className={p.id === heroi?.id ? 'eu' : ''}>
                      {p.nome || 'Sem nome'}
                    </span>
                  ))
                ) : (
                  <span className="vago">ninguém cobre</span>
                )}
              </div>

              {aoEscolher && heroi && (
                <button
                  className={`botao pequeno ${souEu ? '' : 'claro'}`}
                  onClick={() => aoEscolher(souEu ? null : id)}
                >
                  {souEu ? 'deixar o papel' : 'assumir'}
                </button>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

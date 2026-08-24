/**
 * Os dois cartoes de consulta do combate.
 *
 * Ambos aparecem em mais de um lugar — as Posturas no painel do Historiador, os
 * Danos Especiais ali e tambem na caixa de ataque do jogador — entao moram aqui
 * em vez de em cada tela.
 */
import { useState } from 'react'
import { DANOS_ESPECIAIS, POSTURAS } from '../nucleo/regras'
import type { Postura } from '../nucleo/tipos'
import { ICONE_SUCESSO } from './comuns'
import './cartoes-combate.css'

const ORDEM: Postura[] = ['vanguarda', 'aberta', 'defensiva', 'retaguarda']

/**
 * O que cada postura custa e rende (p. 96).
 *
 * A escolha e a primeira coisa da rodada e a que mais muda o resultado, mas o
 * livro descreve as quatro em paginas que ninguem folheia no meio da luta.
 * `destacada` acende a postura que o heroi ja escolheu.
 */
export function CartaoPosturas({
  destacada,
  titulo = 'O que cada postura muda',
}: {
  destacada?: Postura | null
  titulo?: string
}) {
  return (
    <section className="painel">
      <header>
        <h3>{titulo}</h3>
        <span className="direita">da mais ousada à mais cautelosa</span>
      </header>

      <div className="grade-posturas">
        {ORDEM.map((chave) => {
          const p = POSTURAS[chave]
          return (
            <article
              key={chave}
              className={`cartao-postura ${chave} ${destacada === chave ? 'escolhida' : ''}`}
            >
              <div className="cartao-postura-topo">
                <strong>{p.nome}</strong>
                <span className="postura-tipo">{p.tipo}</span>
              </div>

              <p className="postura-atitude">{p.postura}</p>

              <div className="postura-saldo">
                {p.vantagem ? (
                  <div className="ganha">
                    <span>ganha</span>
                    {p.vantagem}
                  </div>
                ) : (
                  <div className="neutra">Nenhuma vantagem nem desvantagem.</div>
                )}
                {p.desvantagem && (
                  <div className="paga">
                    <span>paga</span>
                    {p.desvantagem}
                  </div>
                )}
              </div>

              {p.requisito && <p className="postura-requisito">{p.requisito}</p>}

              <div className="postura-tarefa">
                Tarefa de combate: <strong>{p.tarefa}</strong>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

/**
 * Os quatro Danos Especiais (p. 99).
 *
 * Cada icone de Sucesso num ataque que acertou compra um destes, e varios
 * icones podem repetir o mesmo ou acionar resultados diferentes. Sem isto na
 * tela, o icone vira um numero bonito que ninguem gasta.
 *
 * `doHeroi` chega da caixa de ataque do jogador, ja resolvido para a arma na
 * mao — com os numeros no lugar de "+1 com Machados, +2 com Espadas". Sem ele,
 * mostra a tabela geral.
 */
export function CartaoDanosEspeciais({
  doHeroi,
  titulo = 'Danos Especiais',
  recolhivel = false,
}: {
  doHeroi?: { nome: string; texto: string }[]
  titulo?: string
  recolhivel?: boolean
}) {
  const chave = 'danosEspeciaisAberto'
  const [aberto, setAberto] = useState(
    () => !recolhivel || localStorage.getItem(chave) !== 'nao',
  )

  const personalizado = doHeroi && doHeroi.length > 0

  return (
    <section className="painel">
      <header>
        <h3>{titulo}</h3>
        {recolhivel ? (
          <button
            className="botao claro pequeno direita"
            onClick={() =>
              setAberto((v) => {
                localStorage.setItem(chave, v ? 'nao' : 'sim')
                return !v
              })
            }
          >
            {aberto ? 'recolher' : 'mostrar'}
          </button>
        ) : (
          <span className="direita">1 {ICONE_SUCESSO} por resultado</span>
        )}
      </header>

      {aberto && (
        <>
          <p className="tenue regra-danos">
            Num ataque que acertou, cada ícone de Sucesso {ICONE_SUCESSO} compra um destes. Vários
            ícones podem acionar resultados diferentes, ou o mesmo resultado mais de uma vez.
          </p>

          <div className="lista-danos">
            {personalizado
              ? doHeroi!.map((d) => (
                  <div key={d.nome} className="dano-especial disponivel">
                    <strong>{d.nome}</strong>
                    <span>{d.texto}</span>
                  </div>
                ))
              : DANOS_ESPECIAIS.map((d) => (
                  <div key={d.nome} className="dano-especial">
                    <div className="dano-topo">
                      <strong>{d.nome}</strong>
                      <span className="dano-armas">{d.armas}</span>
                    </div>
                    <span>{d.texto}</span>
                    {d.porProficiencia && (
                      <div className="dano-numeros">
                        {Object.entries(d.porProficiencia).map(([prof, valor]) => (
                          <span key={prof}>
                            {prof} <strong>+{valor}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
          </div>

          {personalizado && (
            <p className="tenue" style={{ marginBottom: 0 }}>
              Só os que a sua arma permite, com os números já resolvidos.
            </p>
          )}
        </>
      )}
    </section>
  )
}

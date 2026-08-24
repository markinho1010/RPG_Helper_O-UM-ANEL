import { useState } from 'react'
import { useMesa } from '../../nucleo/mesa'
import { novoId } from '../../nucleo/personagem'
import type { EstadoConselho, IdPericia, Personagem } from '../../nucleo/tipos'
import { montarJogadaPericia, nomeDaPericia } from '../../nucleo/regras'
import {
  ATITUDES,
  PERICIAS_INTERACAO,
  PERICIAS_INTRODUCAO,
  RESISTENCIAS,
  desfechoDoConselho,
  limiteDeTempo,
  situacaoDoConselho,
  modificadorDaAtitude,
  sucessosDaJogada,
  textoDoDesfecho,
} from '../../nucleo/sociedade'
import { rolar } from '../../nucleo/dados'
import type { Jogada } from '../../nucleo/dados'
import { ResultadoJogada } from '../../componentes/comuns'
import { Dica } from '../../componentes/Ajuda'

export default function Conselho() {
  const { mesa, enviar } = useMesa()
  const [heroiEscolhido, setHeroiEscolhido] = useState('')
  const [periciaEscolhida, setPericiaEscolhida] = useState<IdPericia>('cortesia')
  const [ultima, setUltima] = useState<Jogada | null>(null)

  if (!mesa) return null
  const c = mesa.conselho

  const atualizar = (mudanca: Partial<EstadoConselho>) =>
    enviar({ tipo: 'conselho', conselho: { ...c, ...mudanca } })

  const desfecho = desfechoDoConselho(c)
  const situacao = situacaoDoConselho(c)
  const heroi = mesa.personagens.find((p) => p.id === heroiEscolhido) ?? mesa.personagens[0]

  const registrar = (quem: string, rotulo: string, jogada: Jogada) =>
    enviar({
      tipo: 'rolagem',
      rolagem: {
        id: novoId(),
        em: Date.now(),
        quem,
        rotulo,
        total: jogada.total,
        numeroAlvo: jogada.numeroAlvo,
        sucesso: jogada.sucesso,
        icones: jogada.icones,
        detalhe: jogada.motivo,
        oculta: false,
      },
    })

  /** Joga uma pericia do heroi com o modificador da atitude do publico. */
  const jogarPara = (p: Personagem, pericia: IdPericia, etapa: 'introducao' | 'interacao') => {
    const modificador = modificadorDaAtitude(c.atitude)
    const montagem = montarJogadaPericia(p, pericia, {
      modificador: etapa === 'interacao' ? modificador : 0,
    })
    const jogada = rolar({
      numeroAlvo: montagem.numeroAlvo,
      dadosSucesso: montagem.dadosSucesso,
      favorecida: montagem.favorecida,
      desfavorecida: montagem.desfavorecida,
      exausto: montagem.exausto,
      arrasado: montagem.arrasado,
    })
    setUltima(jogada)
    registrar(p.nome, `${nomeDaPericia(pericia)} (Conselho)`, jogada)

    if (etapa === 'introducao') {
      const limite = limiteDeTempo(c.resistencia, jogada)
      atualizar({
        introducaoFeita: true,
        introducaoSucesso: jogada.sucesso,
        portaVoz: p.id,
        limiteTempo: limite,
        registro: [
          ...c.registro,
          `Introdução — ${p.nome} com ${nomeDaPericia(pericia)}: ${
            jogada.sucesso ? 'sucesso' : 'fracasso'
          }. Limite de tempo ${limite} tentativa(s).`,
        ],
      })
    } else {
      const ganhos = sucessosDaJogada(jogada)
      atualizar({
        tentativasUsadas: c.tentativasUsadas + 1,
        sucessos: c.sucessos + ganhos,
        registro: [
          ...c.registro,
          `${p.nome} com ${nomeDaPericia(pericia)}: ${
            jogada.sucesso ? `+${ganhos} sucesso(s)` : 'sem sucesso'
          }.`,
        ],
      })
    }
  }

  if (!c.ativo) {
    return (
      <section className="painel">
        <header>
          <h3>
            Conselho
            <Dica termo="conselho" />
          </h3>
        </header>
        <p className="tenue" style={{ marginTop: 0 }}>
          Um Conselho é um encontro formal em que muita coisa está em jogo — não uma conversa
          qualquer. A Companhia precisa somar sucessos iguais à Resistência antes de esgotar as
          tentativas.
        </p>
        <div className="campo" style={{ marginBottom: 12 }}>
          <label>O que a Companhia está pedindo?</label>
          <input
            type="text"
            value={c.objetivo}
            placeholder="Passagem por Valfenda, tropas de Bri, o perdão do Prefeito…"
            onChange={(e) => atualizar({ objetivo: e.target.value })}
          />
        </div>

        <h4 className="sub">Resistência do Conselho</h4>
        <div className="resistencias">
          {RESISTENCIAS.map((r) => (
            <button
              key={r.valor}
              className={`cartao-escolha ${c.resistencia === r.valor ? 'ativa' : ''}`}
              onClick={() => atualizar({ resistencia: r.valor })}
            >
              <strong>{r.valor}</strong>
              <span className="cartao-nome">{r.nome}</span>
              <span className="tenue">{r.descricao}</span>
            </button>
          ))}
        </div>

        <h4 className="sub">Atitude do público</h4>
        <p className="tenue" style={{ marginTop: 0 }}>
          Diga aos jogadores como o público os recebe — isso modifica todas as jogadas da
          Interação.
        </p>
        <div className="resistencias">
          {ATITUDES.map((a) => (
            <button
              key={a.id}
              className={`cartao-escolha ${c.atitude === a.id ? 'ativa' : ''}`}
              onClick={() => atualizar({ atitude: a.id as EstadoConselho['atitude'] })}
            >
              <strong>
                {a.modificador > 0 ? '+' : ''}
                {a.modificador}d
              </strong>
              <span className="cartao-nome">{a.nome}</span>
              <span className="tenue">{a.descricao}</span>
            </button>
          ))}
        </div>

        <button
          className="botao"
          style={{ marginTop: 14 }}
          disabled={mesa.personagens.length === 0}
          onClick={() =>
            atualizar({
              ativo: true,
              introducaoFeita: false,
              introducaoSucesso: false,
              limiteTempo: 0,
              tentativasUsadas: 0,
              sucessos: 0,
              registro: [],
            })
          }
        >
          Abrir o Conselho
        </button>
      </section>
    )
  }

  return (
    <div className="conselho">
      <section className="painel">
        <header>
          <h3>
            Conselho
            <Dica termo="conselho" />
          </h3>
          <span className="direita">{c.objetivo || 'sem objetivo declarado'}</span>
        </header>

        <div className="placar-conselho">
          <div className="placar-item">
            <span className="tenue">Sucessos</span>
            <strong>
              {c.sucessos} <em>/ {c.resistencia}</em>
            </strong>
          </div>
          {c.introducaoFeita && (
            <div className="placar-item">
              <span className="tenue">Tentativas</span>
              <strong>
                {c.tentativasUsadas} <em>/ {c.limiteTempo}</em>
              </strong>
            </div>
          )}
          <div className="placar-item">
            <span className="tenue">Atitude do público</span>
            <select
              value={c.atitude}
              onChange={(e) => atualizar({ atitude: e.target.value as EstadoConselho['atitude'] })}
            >
              {ATITUDES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} ({a.modificador > 0 ? '+' : ''}
                  {a.modificador}d)
                </option>
              ))}
            </select>
          </div>
          <button
            className="botao claro pequeno espaco"
            onClick={() => {
              if (confirm('Encerrar este Conselho e limpar o placar?')) {
                atualizar({ ativo: false, registro: [] })
                setUltima(null)
              }
            }}
          >
            encerrar
          </button>
        </div>

        <div className="barra-conselho">
          <div
            className="barra-conselho-preenchida"
            style={{ width: `${Math.min(100, (c.sucessos / Math.max(1, c.resistencia)) * 100)}%` }}
          />
        </div>

        <p className={`situacao-conselho ${situacao.tom}`}>{situacao.texto}</p>

        {!c.introducaoSucesso && c.introducaoFeita && (
          <p className="aviso-desastre">
            <strong>A Introdução falhou.</strong> Se o Conselho terminar sem alcançar a Resistência,
            o resultado não é um simples fracasso — é <strong>Desastre</strong>: a Companhia passa a
            ser vista como ameaça.
          </p>
        )}
      </section>

      {desfecho ? (
        <section className={`painel desfecho-conselho ${desfecho}`}>
          <header>
            <h3>{textoDoDesfecho(desfecho).nome}</h3>
          </header>
          <p>{textoDoDesfecho(desfecho).texto}</p>
          <button
            className="botao"
            onClick={() => {
              atualizar({ ativo: false, registro: [] })
              setUltima(null)
            }}
          >
            Encerrar o Conselho
          </button>
        </section>
      ) : (
        <section className="painel">
          <header>
            <h3>{c.introducaoFeita ? 'Interação' : 'Introdução'}</h3>
            <span className="direita">
              {c.introducaoFeita
                ? 'os sucessos se acumulam até a Resistência'
                : 'o porta-voz apresenta a Companhia e define o limite de tempo'}
            </span>
          </header>

          <ol className="etapas-conselho">
            <li className={c.introducaoFeita ? 'feita' : 'atual'}>
              <strong>Introdução</strong>
              <span>uma jogada do porta-voz define quantas tentativas vocês terão</span>
            </li>
            <li className={c.introducaoFeita ? 'atual' : ''}>
              <strong>Interação</strong>
              <span>cada jogada soma sucessos até alcançar a Resistência</span>
            </li>
          </ol>

          <div className="escolha-jogada">
            <div className="campo">
              <label>{c.introducaoFeita ? 'Quem age' : 'Porta-voz'}</label>
              <select
                value={heroi?.id ?? ''}
                onChange={(e) => setHeroiEscolhido(e.target.value)}
              >
                {mesa.personagens.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label>Perícia</label>
              <select
                value={periciaEscolhida}
                onChange={(e) => setPericiaEscolhida(e.target.value as IdPericia)}
              >
                {(c.introducaoFeita ? PERICIAS_INTERACAO : PERICIAS_INTRODUCAO).map((x) => (
                  <option key={x.pericia} value={x.pericia}>
                    {nomeDaPericia(x.pericia as IdPericia)}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="botao"
              disabled={!heroi}
              onClick={() =>
                heroi && jogarPara(heroi, periciaEscolhida, c.introducaoFeita ? 'interacao' : 'introducao')
              }
            >
              Jogar
            </button>
          </div>

          <div className="pericias-sugeridas">
            {(c.introducaoFeita ? PERICIAS_INTERACAO : PERICIAS_INTRODUCAO).map((x) => (
              <button
                key={x.pericia}
                className={`sugestao-pericia ${periciaEscolhida === x.pericia ? 'ativa' : ''}`}
                onClick={() => setPericiaEscolhida(x.pericia as IdPericia)}
              >
                <strong>{nomeDaPericia(x.pericia as IdPericia)}</strong>
                <span className="tenue">{x.texto}</span>
              </button>
            ))}
          </div>
          <p className="tenue">
            Outras perícias podem servir, a critério do Historiador — estas são as que o livro
            sugere.
          </p>

          {c.introducaoFeita && (
            <div className="ajuste-manual">
              <span className="tenue">
                Se o jogador rolou pela própria ficha, registre aqui — some os ícones de Sucesso,
                porque cada um vale um sucesso a mais.
              </span>
              <div className="linha">
                {[0, 1, 2, 3].map((icones) => (
                  <button
                    key={icones}
                    className="botao claro pequeno"
                    title={`Sucesso com ${icones} ícone(s): vale ${1 + icones} sucesso(s)`}
                    onClick={() =>
                      atualizar({
                        tentativasUsadas: c.tentativasUsadas + 1,
                        sucessos: c.sucessos + 1 + icones,
                        registro: [
                          ...c.registro,
                          `Sucesso registrado à mão: +${1 + icones} (${icones} ícone(s)).`,
                        ],
                      })
                    }
                  >
                    + sucesso{icones > 0 ? ` e ${icones} ✦` : ''}
                  </button>
                ))}
                <button
                  className="botao claro pequeno"
                  onClick={() =>
                    atualizar({
                      tentativasUsadas: c.tentativasUsadas + 1,
                      registro: [...c.registro, 'Fracasso registrado à mão.'],
                    })
                  }
                >
                  + fracasso
                </button>
                <button
                  className="botao claro pequeno"
                  onClick={() =>
                    atualizar({
                      sucessos: Math.max(0, c.sucessos - 1),
                      tentativasUsadas: Math.max(0, c.tentativasUsadas - 1),
                    })
                  }
                >
                  desfazer
                </button>
              </div>
            </div>
          )}

          {ultima && (
            <div style={{ marginTop: 12 }}>
              <ResultadoJogada jogada={ultima} />
            </div>
          )}
        </section>
      )}

      {c.registro.length > 0 && (
        <section className="painel">
          <header>
            <h3>Andamento</h3>
          </header>
          <ol className="registro-conselho">
            {c.registro.map((linha, i) => (
              <li key={i}>{linha}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
